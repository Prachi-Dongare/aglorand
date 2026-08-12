"""
TrustLedger client service for Agent Backend.
Interacts with the real TrustLedger API on port 4021 (Hono + @x402/hono backend).
Endpoints:
  - GET /health
  - POST /api/data (x402 protected resource)
  - GET /api/audit/:requestId (Audit record lookup)
"""

import httpx
import os
import re
import json
import logging
from typing import Dict, Any, Optional, List, Union
from dataclasses import dataclass, field, asdict
from enum import Enum

# Configure logger for TrustLedger interactions
logger = logging.getLogger("trustledger.client")
if not logger.handlers:
    handler = logging.StreamHandler()
    formatter = logging.Formatter(
        "[%(asctime)s] [%(name)s] [%(levelname)s] %(message)s"
    )
    handler.setFormatter(formatter)
    logger.addHandler(handler)
    logger.setLevel(logging.INFO)


class PaymentState(Enum):
    """Payment states in the x402 flow."""
    NOT_REQUIRED = "not_required"
    REQUIRED = "payment_required"
    AUTHORIZING = "payment_authorizing"
    COMPLETED = "paid"
    BLOCKED = "blocked"


class AgentActivityState(Enum):
    """Agent workflow activity states."""
    THINKING = "thinking"
    PROVIDER_SELECTED = "provider_selected"
    RISK_CHECK = "risk_check"
    PAYMENT_REQUIRED = "payment_required"
    PAYMENT_AUTHORIZING = "payment_authorizing"
    PAID = "paid"
    RETRIEVING = "retrieving"
    AUDITED = "audited"
    FINAL = "final"
    ERROR = "error"


@dataclass
class AuditInfo:
    """Normalized audit information from TrustLedger."""
    audit_id: str
    transaction_id: str
    response_hash: str
    decision: str
    risk_score: float
    verified: bool
    request_id: Optional[str] = None
    payment_tx_id: Optional[str] = None
    audit_tx_id: Optional[str] = None
    confidence: Optional[float] = None
    reason: Optional[str] = None
    wallet: Optional[str] = None
    service: Optional[str] = None
    amount: Optional[str] = None
    timestamp: Optional[str] = None
    status: Optional[str] = None

    def to_dict(self) -> Dict[str, Any]:
        """Convert to dictionary representation."""
        return {
            "audit_id": self.audit_id,
            "transaction_id": self.transaction_id,
            "response_hash": self.response_hash,
            "decision": self.decision,
            "risk_score": self.risk_score,
            "verified": self.verified,
            "request_id": self.request_id,
            "payment_tx_id": self.payment_tx_id,
            "audit_tx_id": self.audit_tx_id,
            "confidence": self.confidence,
            "reason": self.reason,
            "wallet": self.wallet,
            "service": self.service,
            "amount": self.amount,
            "timestamp": self.timestamp,
            "status": self.status,
        }


@dataclass
class PaymentRequirements:
    """Parsed x402 payment requirements."""
    amount: Optional[float] = None
    currency: str = "USDC"
    price: Optional[str] = None
    scheme: Optional[str] = "exact"
    network: Optional[str] = None
    pay_to: Optional[str] = None
    asset_id: Optional[int] = None
    reason: Optional[str] = "Access to TrustLedger API"
    payment_url: Optional[str] = None
    expires_at: Optional[str] = None
    raw_challenge: Optional[Dict[str, Any]] = None

    def to_dict(self) -> Dict[str, Any]:
        return {
            "amount": self.amount,
            "currency": self.currency,
            "price": self.price,
            "scheme": self.scheme,
            "network": self.network,
            "pay_to": self.pay_to,
            "asset_id": self.asset_id,
            "reason": self.reason,
            "payment_url": self.payment_url,
            "expires_at": self.expires_at,
        }


@dataclass
class TrustLedgerResponse:
    """Structured response from TrustLedger client."""
    status: str  # "success", "payment_required", "blocked", "error"
    request_id: Optional[str] = None
    provider_id: Optional[str] = None
    data: Optional[Dict[str, Any]] = None
    audit: Optional[AuditInfo] = None
    payment_required: Optional[PaymentRequirements] = None
    error: Optional[str] = None
    raw_response: Optional[Any] = None


def normalize_audit_data(raw_data: Union[Dict[str, Any], Any]) -> Optional[AuditInfo]:
    """
    Normalize raw audit data from TrustLedger (handles both camelCase and snake_case).
    
    Fields supported:
      - requestId / request_id
      - paymentTxId / payment_txid / transaction_id / txid
      - auditTxId / audit_txid / audit_id
      - responseHash / response_hash
      - riskScore / risk_score
      - confidence
      - decision
      - reason
      - wallet
      - service
      - amount
      - timestamp
      - status / auditStatus
    """
    if not isinstance(raw_data, dict):
        return None

    request_id = str(raw_data.get("requestId") or raw_data.get("request_id") or "")
    payment_tx = str(
        raw_data.get("paymentTxId")
        or raw_data.get("payment_txid")
        or raw_data.get("transaction_id")
        or raw_data.get("txid")
        or ""
    )
    audit_tx = str(
        raw_data.get("auditTxId")
        or raw_data.get("audit_txid")
        or raw_data.get("audit_id")
        or ""
    )
    response_hash = str(
        raw_data.get("responseHash") or raw_data.get("response_hash") or ""
    )
    decision = str(raw_data.get("decision") or "APPROVED")
    
    # Parse risk score (handle 0-1 float or 0-100 int)
    raw_risk = raw_data.get("riskScore") if "riskScore" in raw_data else raw_data.get("risk_score")
    try:
        risk_score = float(raw_risk) if raw_risk is not None else 0.0
    except (ValueError, TypeError):
        risk_score = 0.0

    raw_confidence = raw_data.get("confidence")
    try:
        confidence = float(raw_confidence) if raw_confidence is not None else None
    except (ValueError, TypeError):
        confidence = None

    reason = raw_data.get("reason")
    wallet = raw_data.get("wallet")
    service = raw_data.get("service")
    amount = raw_data.get("amount")
    timestamp = raw_data.get("timestamp")
    status = raw_data.get("status") or raw_data.get("auditStatus")

    # Determine verification flag
    verified = bool(
        raw_data.get("verified", False)
        or status == "AUDIT_COMPLETE"
        or (bool(audit_tx) and bool(response_hash))
    )

    # Primary identifiers for Agent UI
    audit_id = audit_tx if audit_tx else (f"AUD-{request_id[:8]}" if request_id else "AUD-UNKNOWN")
    transaction_id = payment_tx if payment_tx else (f"TXN-{request_id[:8]}" if request_id else "TXN-UNKNOWN")

    return AuditInfo(
        audit_id=audit_id,
        transaction_id=transaction_id,
        response_hash=response_hash,
        decision=decision,
        risk_score=risk_score,
        verified=verified,
        request_id=request_id or None,
        payment_tx_id=payment_tx or None,
        audit_tx_id=audit_tx or None,
        confidence=confidence,
        reason=reason,
        wallet=wallet,
        service=service,
        amount=amount,
        timestamp=timestamp,
        status=status,
    )


def parse_x402_challenge(status_code: int, headers: httpx.Headers, body: Any) -> PaymentRequirements:
    """
    Parse x402 402 challenge response into structured PaymentRequirements.
    Supports:
      1. @x402/hono base64 `payment-required` header with accepts array:
         {
           "accepts": [{ "scheme": "exact", "network": "...", "amount": "10000", "asset": "10458941", "payTo": "...", "extra": { "decimals": 6 } }]
         }
      2. JSON body with accepts array
      3. Flat amount / price / currency fields
    """
    challenge_dict = body if isinstance(body, dict) else {}

    # Check payment-required header if body is empty or doesn't have accepts
    if not challenge_dict.get("accepts"):
        payment_header = headers.get("payment-required") or headers.get("x402-payment-required")
        if payment_header:
            try:
                import base64
                decoded_header = json.loads(base64.b64decode(payment_header).decode("utf-8"))
                if isinstance(decoded_header, dict):
                    challenge_dict = decoded_header
            except Exception as e:
                logger.debug(f"Could not base64-decode payment-required header: {e}")

    reqs = PaymentRequirements(raw_challenge=challenge_dict)

    if isinstance(challenge_dict, dict):
        accepts = challenge_dict.get("accepts")
        if isinstance(accepts, list) and len(accepts) > 0:
            first_accept = accepts[0]
            if isinstance(first_accept, dict):
                reqs.scheme = first_accept.get("scheme", "exact")
                reqs.price = first_accept.get("price")
                reqs.network = first_accept.get("network")
                reqs.pay_to = first_accept.get("payTo") or first_accept.get("pay_to")
                
                extra = first_accept.get("extra") or {}
                if isinstance(extra, dict):
                    reqs.asset_id = extra.get("asset")
                    decimals = int(extra.get("decimals", 6))
                else:
                    decimals = 6

                if not reqs.asset_id and "asset" in first_accept:
                    try:
                        reqs.asset_id = int(first_accept["asset"])
                    except (ValueError, TypeError):
                        pass

                # Parse base units amount (e.g. "10000" with decimals 6 -> 0.01)
                raw_amt = first_accept.get("amount")
                if raw_amt is not None:
                    try:
                        numeric_amt = float(raw_amt)
                        if numeric_amt > 100:  # Base units format
                            reqs.amount = numeric_amt / (10 ** decimals)
                        else:
                            reqs.amount = numeric_amt
                    except (ValueError, TypeError):
                        pass

                # Parse numerical amount from price string if available
                if reqs.price and reqs.amount is None:
                    match = re.search(r"[\d.]+", reqs.price)
                    if match:
                        try:
                            reqs.amount = float(match.group(0))
                        except ValueError:
                            pass

                if reqs.amount is not None and not reqs.price:
                    reqs.price = f"${reqs.amount:.2f}"

                reqs.currency = "USDC" if reqs.asset_id else "ALGO"

        # Check resource description
        resource = challenge_dict.get("resource")
        if isinstance(resource, dict) and "description" in resource:
            reqs.reason = str(resource["description"])

        # Fallback to flat fields
        if reqs.amount is None and "amount" in challenge_dict:
            try:
                reqs.amount = float(challenge_dict["amount"])
            except (ValueError, TypeError):
                pass

        if "currency" in challenge_dict:
            reqs.currency = str(challenge_dict["currency"])
        elif "asset" in challenge_dict:
            reqs.currency = str(challenge_dict["asset"])

        if "reason" in challenge_dict:
            reqs.reason = str(challenge_dict["reason"])
        elif "description" in challenge_dict:
            reqs.reason = str(challenge_dict["description"])

        if "payment_url" in challenge_dict:
            reqs.payment_url = str(challenge_dict["payment_url"])
        if "expires_at" in challenge_dict:
            reqs.expires_at = str(challenge_dict["expires_at"])

    # Fallback default if amount not resolved
    if reqs.amount is None:
        reqs.amount = 0.01
        reqs.price = "$0.01"

    return reqs


class TrustLedgerClient:
    """
    Client for the real TrustLedger API on port 4021.
    Source of truth: Hono backend with @x402/hono middleware.
    """

    def __init__(self, base_url: Optional[str] = None):
        """Initialize TrustLedger client."""
        self.base_url = (
            base_url
            or os.getenv("TRUSTLEDGER_BASE_URL", "http://localhost:4021")
        ).rstrip("/")
        self.agent_wallet = os.getenv(
            "AGENT_WALLET",
            "AGENT_WALLET_ADDRESS_PLACEHOLDER"
        )
        self.timeout = 30.0

    def _log_raw_response(
        self,
        method: str,
        url: str,
        status_code: int,
        headers: httpx.Headers,
        text: str
    ):
        """Explicitly print/log raw HTTP response before parsing."""
        print(f"\n--- [TrustLedger Raw HTTP Response] ---")
        print(f"Request: {method} {url}")
        print(f"Status:  {status_code}")
        print(f"Headers: {dict(headers)}")
        print(f"Body:    {text}")
        print(f"---------------------------------------\n")
        logger.info(
            "TrustLedger response [%s %s] -> Status %d: %s",
            method,
            url,
            status_code,
            text[:300] + ("..." if len(text) > 300 else "")
        )

    async def check_health(self) -> Dict[str, Any]:
        """
        Check health of TrustLedger backend on /health (or /api/health fallback).
        """
        urls = [f"{self.base_url}/health", f"{self.base_url}/api/health"]
        last_error = None

        async with httpx.AsyncClient() as client:
            for url in urls:
                try:
                    response = await client.get(url, timeout=5.0)
                    self._log_raw_response("GET", url, response.status_code, response.headers, response.text)
                    if response.is_success:
                        try:
                            return response.json()
                        except Exception:
                            return {"status": "ok", "raw": response.text}
                except Exception as e:
                    last_error = e

        logger.warning(f"TrustLedger health check failed across endpoints: {last_error}")
        return {"status": "unreachable", "error": str(last_error)}

    async def get_providers(self) -> Dict[str, Any]:
        """
        Discover available providers.
        Tries GET /api/providers; if not defined on real backend, returns supported list.
        """
        url = f"{self.base_url}/api/providers"
        try:
            async with httpx.AsyncClient() as client:
                response = await client.get(url, timeout=self.timeout)
                self._log_raw_response("GET", url, response.status_code, response.headers, response.text)
                if response.is_success:
                    data = response.json()
                    return data
        except Exception as e:
            logger.info(f"Endpoint {url} not available ({e}); using default provider directory")

        # Standard supported providers
        return {
            "providers": [
                {
                    "id": "premium-weather-api",
                    "name": "Premium Weather API",
                    "price": "$0.01",
                    "asset": "USDC"
                },
                {
                    "id": "market-data-api",
                    "name": "Market Data API",
                    "price": "$0.01",
                    "asset": "USDC"
                },
                {
                    "id": "gpu-compute-api",
                    "name": "GPU Compute API",
                    "price": "$0.01",
                    "asset": "USDC"
                },
                {
                    "id": "image-generation-api",
                    "name": "Image Generation API",
                    "price": "$0.01",
                    "asset": "USDC"
                }
            ]
        }

    async def request_data(
        self,
        request_id: Optional[str] = None,
        provider_id: Optional[str] = None,
        parameters: Optional[Dict[str, Any]] = None,
        payment_proof: Optional[str] = None,
        custom_headers: Optional[Dict[str, str]] = None
    ) -> TrustLedgerResponse:
        """
        Call the real TrustLedger protected endpoint `POST /api/data`.
        
        Flow:
          1. First request (without payment proof) -> returns HTTP 402 with x402 challenge.
          2. Retry request (with payment proof/authorization) -> returns HTTP 200 with response & requestId.
          3. If 200, queries GET /api/audit/{requestId} to retrieve settled on-chain audit.
        """
        url = f"{self.base_url}/api/data"
        headers = {"Content-Type": "application/json"}
        
        if custom_headers:
            headers.update(custom_headers)
            
        if payment_proof:
            # Pass x402 payment proof token / transaction authorization
            if not payment_proof.startswith("Bearer ") and not payment_proof.startswith("x402 "):
                headers["Authorization"] = f"Bearer {payment_proof}"
            else:
                headers["Authorization"] = payment_proof
            headers["X-PAYMENT-PROOF"] = payment_proof

        payload = {
            "request_id": request_id or "",
            "provider_id": provider_id or "premium-weather-api",
            "agent_wallet": self.agent_wallet,
            "parameters": parameters or {}
        }

        try:
            async with httpx.AsyncClient() as client:
                response = await client.post(
                    url,
                    json=payload,
                    headers=headers,
                    timeout=self.timeout
                )
                
                # Explicitly log raw response
                self._log_raw_response("POST", url, response.status_code, response.headers, response.text)

                # -------------------------------------------------------------
                # 1. HTTP 402 PAYMENT REQUIRED (x402 Challenge)
                # -------------------------------------------------------------
                if response.status_code == 402:
                    try:
                        raw_json = response.json()
                    except Exception:
                        raw_json = {"error": response.text}
                        
                    payment_reqs = parse_x402_challenge(response.status_code, response.headers, raw_json)
                    return TrustLedgerResponse(
                        status="payment_required",
                        request_id=request_id,
                        provider_id=provider_id,
                        payment_required=payment_reqs,
                        raw_response=raw_json
                    )

                # -------------------------------------------------------------
                # 2. HTTP 403 FORBIDDEN / BLOCKED
                # -------------------------------------------------------------
                if response.status_code == 403:
                    try:
                        err_json = response.json()
                        err_msg = err_json.get("reason") or err_json.get("message") or "Payment blocked by policy"
                    except Exception:
                        err_msg = response.text or "Request blocked by risk analysis"
                        
                    return TrustLedgerResponse(
                        status="blocked",
                        request_id=request_id,
                        provider_id=provider_id,
                        error=err_msg,
                        raw_response=response.text
                    )

                # -------------------------------------------------------------
                # 3. HTTP 200 SUCCESS (Protected Resource Fulfilled)
                # -------------------------------------------------------------
                if response.status_code == 200:
                    try:
                        response_json = response.json()
                    except Exception as e:
                        logger.error(f"Failed to parse 200 JSON: {e}")
                        response_json = {"raw": response.text}

                    # Extract requestId from real response
                    res_request_id = (
                        response_json.get("requestId")
                        or response_json.get("request_id")
                        or request_id
                    )

                    # Initial audit normalization from response payload
                    audit_info = normalize_audit_data(response_json)

                    # Check decision status in response
                    decision = response_json.get("decision", "APPROVED")
                    if str(decision).upper() == "BLOCKED":
                        return TrustLedgerResponse(
                            status="blocked",
                            request_id=res_request_id,
                            provider_id=provider_id,
                            error=response_json.get("reason", "Transaction blocked"),
                            audit=audit_info,
                            raw_response=response_json
                        )

                    # Attempt to fetch full settled audit record from GET /api/audit/:requestId
                    if res_request_id:
                        detailed_audit = await self.get_audit_record(res_request_id)
                        if detailed_audit:
                            audit_info = detailed_audit

                    # Extract provider data
                    data_payload = response_json.get("data")
                    if data_payload is None:
                        # Real backend returns data fields directly in response_json
                        data_payload = {
                            "message": response_json.get("message", "TrustLedger protected API response"),
                            "requestId": res_request_id,
                            "timestamp": response_json.get("timestamp"),
                            "provider": provider_id
                        }
                        if parameters:
                            data_payload.update(parameters)

                    return TrustLedgerResponse(
                        status="success",
                        request_id=res_request_id,
                        provider_id=provider_id,
                        data=data_payload,
                        audit=audit_info,
                        raw_response=response_json
                    )

                # -------------------------------------------------------------
                # 4. Other Error Codes
                # -------------------------------------------------------------
                return TrustLedgerResponse(
                    status="error",
                    request_id=request_id,
                    provider_id=provider_id,
                    error=f"TrustLedger returned HTTP {response.status_code}: {response.text}",
                    raw_response=response.text
                )

        except httpx.TimeoutException:
            logger.error(f"Timeout calling TrustLedger at {url}")
            return TrustLedgerResponse(
                status="error",
                request_id=request_id,
                provider_id=provider_id,
                error="TrustLedger request timeout"
            )
        except Exception as e:
            logger.exception(f"Unexpected error communicating with TrustLedger: {e}")
            return TrustLedgerResponse(
                status="error",
                request_id=request_id,
                provider_id=provider_id,
                error=f"TrustLedger connection error: {str(e)}"
            )

    async def get_audit_record(self, request_id: str) -> Optional[AuditInfo]:
        """
        Fetch audit record from `GET /api/audit/:requestId`.
        Real TrustLedger endpoint returns:
          {
            "success": true,
            "audit": {
              "requestId": "...",
              "paymentTxId": "...",
              "auditTxId": "...",
              "wallet": "...",
              "service": "...",
              "amount": "$0.01",
              "decision": "APPROVED",
              "reason": "Normal Behaviour",
              "riskScore": 18,
              "confidence": 95,
              "responseHash": "...",
              "timestamp": "...",
              "status": "AUDIT_COMPLETE"
            }
          }
        """
        url = f"{self.base_url}/api/audit/{request_id}"
        try:
            async with httpx.AsyncClient() as client:
                response = await client.get(url, timeout=self.timeout)
                self._log_raw_response("GET", url, response.status_code, response.headers, response.text)
                
                if response.status_code == 200:
                    data = response.json()
                    audit_dict = data.get("audit") if isinstance(data, dict) else None
                    if audit_dict and isinstance(audit_dict, dict):
                        return normalize_audit_data(audit_dict)
                    elif isinstance(data, dict):
                        return normalize_audit_data(data)
                elif response.status_code == 404:
                    logger.info(f"Audit record not found yet for request {request_id}")
                    return None
        except Exception as e:
            logger.warning(f"Failed to query audit record for {request_id}: {e}")
            return None

        return None

    def validate_provider(self, provider_id: str, available_providers: Union[List[Any], Dict[str, Any]]) -> bool:
        """
        Validate provider existence against provider list (handles strings or dicts).
        """
        if isinstance(available_providers, dict):
            providers_list = available_providers.get("providers", [])
        elif isinstance(available_providers, list):
            providers_list = available_providers
        else:
            return True

        if not providers_list:
            return True

        for p in providers_list:
            if isinstance(p, str) and p.lower() == provider_id.lower():
                return True
            elif isinstance(p, dict) and str(p.get("id", "")).lower() == provider_id.lower():
                return True
        return False


class PaymentService:
    """Service for managing x402 payment requirements and formatting."""

    def __init__(self, trustledger_client: Optional[TrustLedgerClient] = None):
        self.trustledger = trustledger_client or TrustLedgerClient()

    def extract_payment_requirements(
        self,
        payment_data: Union[PaymentRequirements, Dict[str, Any], None]
    ) -> Dict[str, Any]:
        """Convert payment requirements into a clean dictionary for Agent responses."""
        if isinstance(payment_data, PaymentRequirements):
            return payment_data.to_dict()
        elif isinstance(payment_data, dict):
            return payment_data
        return {
            "amount": 0.01,
            "currency": "USDC",
            "price": "$0.01",
            "reason": "API access payment"
        }

    def format_payment_message(
        self,
        payment_requirements: Dict[str, Any]
    ) -> str:
        """Format payment requirements into human-friendly text."""
        price = payment_requirements.get("price")
        amount = payment_requirements.get("amount", 0.01)
        currency = payment_requirements.get("currency", "USDC")
        reason = payment_requirements.get("reason", "TrustLedger API access")
        
        display_cost = price if price else f"{amount} {currency}"
        return f"Payment required: {display_cost} ({reason})"

