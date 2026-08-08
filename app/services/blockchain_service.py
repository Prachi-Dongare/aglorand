"""Service layer for orchestrating TrustLedger blockchain operations."""

from __future__ import annotations

import logging
from typing import Any, Dict, Optional

from app.blockchain.audit_storage import store_audit_record as store_audit_record_impl
from app.blockchain.explorer import get_account_url, get_transaction_url
from app.blockchain.transaction import send_payment as send_payment_impl
from app.blockchain.verification import verify_transaction as verify_transaction_impl
from app.blockchain.wallet import create_wallet as create_wallet_impl
from app.blockchain.wallet import get_wallet_balance as get_wallet_balance_impl

logger = logging.getLogger(__name__)


class BlockchainService:
    """Thin orchestration layer for blockchain-related workflows."""

    def create_wallet(self) -> Dict[str, Any]:
        """Create a new wallet using the reusable wallet module."""
        try:
            return create_wallet_impl()
        except Exception as exc:
            logger.exception("Wallet creation failed")
            return {"success": False, "error": str(exc)}

    def get_wallet_balance(self) -> Dict[str, Any]:
        """Fetch the configured wallet balance using the reusable wallet module."""
        try:
            result = get_wallet_balance_impl()
            if not result.get("success", False):
                logger.error("Wallet balance lookup failed: %s", result.get("error"))
                return {"success": False, "error": "Wallet balance lookup failed"}
            return result
        except Exception:
            logger.exception("Wallet balance lookup failed")
            return {"success": False, "error": "Wallet balance lookup failed"}

    def send_payment(
        self,
        receiver: str,
        amount_microalgos: int,
        note: Optional[bytes] = None,
    ) -> Dict[str, Any]:
        """Send a payment by delegating to the reusable transaction module."""
        try:
            result = send_payment_impl(receiver, amount_microalgos, note)
            if not result.get("success", False):
                logger.error("Payment transaction failed: %s", result.get("error"))
                return {"success": False, "error": "Payment transaction failed"}
            return result
        except Exception:
            logger.exception("Payment transaction failed")
            return {"success": False, "error": "Payment transaction failed"}

    def store_audit_record(
        self,
        request_id: str,
        response_hash: str,
        payment_txid: str,
        decision: str,
        risk_score: int,
        reason: str,
    ) -> Dict[str, Any]:
        """Store an audit record using the reusable audit module."""
        try:
            result = store_audit_record_impl(
                request_id=request_id,
                response_hash=response_hash,
                payment_txid=payment_txid,
                decision=decision,
                risk_score=risk_score,
                reason=reason,
            )
            if not result.get("success", False):
                logger.error("Audit storage failed: %s", result.get("error"))
                return {"success": False, "error": "Audit storage failed"}
            return result
        except Exception:
            logger.exception("Audit storage failed")
            return {"success": False, "error": "Audit storage failed"}

    def verify_transaction(self, txid: str) -> Dict[str, Any]:
        """Verify a transaction using the reusable verification module."""
        try:
            result = verify_transaction_impl(txid)
            if not result.get("verified", False):
                logger.error("Transaction verification failed: %s", result.get("error"))
                return {"verified": False, "error": "Transaction verification failed"}
            return result
        except Exception:
            logger.exception("Transaction verification failed")
            return {"verified": False, "error": "Transaction verification failed"}

    def get_transaction_link(self, txid: str) -> Dict[str, Any]:
        """Return a transaction explorer link using the reusable explorer module."""
        try:
            return {"success": True, "url": get_transaction_url(txid)}
        except Exception as exc:
            logger.exception("Transaction link generation failed")
            return {"success": False, "error": str(exc)}

    def get_wallet_link(self, address: str) -> Dict[str, Any]:
        """Return an account explorer link using the reusable explorer module."""
        try:
            return {"success": True, "url": get_account_url(address)}
        except Exception as exc:
            logger.exception("Wallet link generation failed")
            return {"success": False, "error": str(exc)}
