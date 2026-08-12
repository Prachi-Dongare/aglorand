"""
Real API Contract Tests for Agent TrustLedger Client.
Validates:
  1. Raw HTTP response logging before parsing
  2. x402 402 challenge parsing (accepts, price, network, payTo, extra.asset)
  3. POST /api/data response normalization (requestId, responseHash, riskScore, etc.)
  4. GET /api/audit/:requestId settlement normalization
  5. Provider polymorphism (list of strings, list of objects, dicts)
  6. End-to-end Chat and Retry flow against real API shapes
"""

import sys
import os
import unittest
import asyncio
import httpx
from unittest.mock import patch, MagicMock

# Add backend directory to sys.path
sys.path.insert(0, os.path.dirname(__file__))

from services.trustledger import (
    TrustLedgerClient,
    PaymentService,
    AuditInfo,
    PaymentRequirements,
    normalize_audit_data,
    parse_x402_challenge,
    AgentActivityState,
)
from schemas import ChatRequest
from api.chat import chat, retry_payment, sessions, session_activities


class Colors:
    GREEN = '\033[92m'
    RED = '\033[91m'
    YELLOW = '\033[93m'
    BLUE = '\033[94m'
    RESET = '\033[0m'


class TestRealTrustLedgerContract(unittest.TestCase):
    """Test suite for the real TrustLedger API contract."""

    def setUp(self):
        self.client = TrustLedgerClient("http://localhost:4021")
        self.payment_service = PaymentService(self.client)
        sessions.clear()
        session_activities.clear()

    def test_01_parse_x402_challenge_hono(self):
        """Test parsing of real @x402/hono 402 response."""
        print(f"\n{Colors.BLUE}[Test 1] Parsing real @x402/hono 402 response...{Colors.RESET}")
        
        raw_402_body = {
            "accepts": [
                {
                    "scheme": "exact",
                    "price": "$0.01",
                    "network": "algorand:testnet",
                    "payTo": "TEST_ALGORAND_RECEIVER_ADDRESS_4021",
                    "extra": {
                        "asset": 10458941
                    }
                }
            ],
            "description": "TrustLedger protected API resource"
        }
        
        headers = httpx.Headers({"Content-Type": "application/json"})
        reqs = parse_x402_challenge(402, headers, raw_402_body)
        
        print(f"Parsed payment requirements: {reqs.to_dict()}")
        
        self.assertEqual(reqs.scheme, "exact")
        self.assertEqual(reqs.price, "$0.01")
        self.assertEqual(reqs.amount, 0.01)
        self.assertEqual(reqs.currency, "USDC")
        self.assertEqual(reqs.network, "algorand:testnet")
        self.assertEqual(reqs.pay_to, "TEST_ALGORAND_RECEIVER_ADDRESS_4021")
        self.assertEqual(reqs.asset_id, 10458941)
        self.assertEqual(reqs.reason, "TrustLedger protected API resource")
        print(f"{Colors.GREEN}[PASS] 402 challenge correctly parsed{Colors.RESET}")

    def test_02_normalize_audit_data_camelcase(self):
        """Test normalization of real TrustLedger camelCase fields from POST /api/data."""
        print(f"\n{Colors.BLUE}[Test 2] Normalizing camelCase POST /api/data payload...{Colors.RESET}")
        
        raw_200_data = {
            "message": "TrustLedger protected API response",
            "requestId": "550e8400-e29b-41d4-a716-446655440000",
            "decision": "APPROVED",
            "reason": "Normal Behaviour",
            "riskScore": 18,
            "confidence": 95,
            "timestamp": "2026-08-12T18:30:00.000Z",
            "responseHash": "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855",
            "auditStatus": "HASH_CREATED"
        }
        
        audit_info = normalize_audit_data(raw_200_data)
        self.assertIsNotNone(audit_info)
        
        print(f"Normalized AuditInfo: {audit_info.to_dict()}")
        
        self.assertEqual(audit_info.request_id, "550e8400-e29b-41d4-a716-446655440000")
        self.assertEqual(audit_info.decision, "APPROVED")
        self.assertEqual(audit_info.reason, "Normal Behaviour")
        self.assertEqual(audit_info.risk_score, 18.0)
        self.assertEqual(audit_info.confidence, 95.0)
        self.assertEqual(audit_info.response_hash, "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855")
        self.assertEqual(audit_info.status, "HASH_CREATED")
        print(f"{Colors.GREEN}[PASS] POST /api/data payload normalized successfully{Colors.RESET}")

    def test_03_normalize_audit_record_lookup(self):
        """Test normalization of settled audit record from GET /api/audit/:requestId."""
        print(f"\n{Colors.BLUE}[Test 3] Normalizing settled audit record from GET /api/audit/:requestId...{Colors.RESET}")
        
        raw_audit_lookup = {
            "success": True,
            "audit": {
                "requestId": "550e8400-e29b-41d4-a716-446655440000",
                "paymentTxId": "TXN_PAYMENT_ALGORAND_001",
                "auditTxId": "TXN_AUDIT_ALGORAND_002",
                "wallet": "CLIENT_WALLET_ADDRESS_ABC",
                "service": "TrustLedger AI API",
                "amount": "$0.01",
                "decision": "APPROVED",
                "reason": "Normal Behaviour",
                "riskScore": 18,
                "confidence": 95,
                "responseHash": "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855",
                "timestamp": "2026-08-12T18:30:00.000Z",
                "status": "AUDIT_COMPLETE"
            }
        }
        
        audit_info = normalize_audit_data(raw_audit_lookup["audit"])
        self.assertIsNotNone(audit_info)
        
        print(f"Settled AuditInfo: {audit_info.to_dict()}")
        
        self.assertEqual(audit_info.audit_id, "TXN_AUDIT_ALGORAND_002")
        self.assertEqual(audit_info.transaction_id, "TXN_PAYMENT_ALGORAND_001")
        self.assertEqual(audit_info.payment_tx_id, "TXN_PAYMENT_ALGORAND_001")
        self.assertEqual(audit_info.audit_tx_id, "TXN_AUDIT_ALGORAND_002")
        self.assertEqual(audit_info.wallet, "CLIENT_WALLET_ADDRESS_ABC")
        self.assertEqual(audit_info.status, "AUDIT_COMPLETE")
        self.assertTrue(audit_info.verified)
        print(f"{Colors.GREEN}[PASS] GET /api/audit/:requestId record normalized successfully{Colors.RESET}")

    def test_04_provider_validation_polymorphism(self):
        """Test provider validation handles strings, dicts, and nested structures."""
        print(f"\n{Colors.BLUE}[Test 4] Testing provider validation polymorphism...{Colors.RESET}")
        
        # Format 1: List of strings
        p_list_strings = ["premium-weather-api", "market-data-api"]
        self.assertTrue(self.client.validate_provider("premium-weather-api", p_list_strings))
        self.assertFalse(self.client.validate_provider("unknown-api", p_list_strings))
        
        # Format 2: List of dicts
        p_list_dicts = [{"id": "premium-weather-api", "name": "Weather"}, {"id": "market-data-api"}]
        self.assertTrue(self.client.validate_provider("premium-weather-api", p_list_dicts))
        self.assertFalse(self.client.validate_provider("unknown-api", p_list_dicts))
        
        # Format 3: Dict with providers key
        p_dict = {"providers": ["premium-weather-api", "gpu-compute-api"]}
        self.assertTrue(self.client.validate_provider("gpu-compute-api", p_dict))
        self.assertFalse(self.client.validate_provider("unknown-api", p_dict))
        
        print(f"{Colors.GREEN}[PASS] Provider polymorphism handled robustly{Colors.RESET}")

    def test_05_raw_response_logging(self):
        """Verify that _log_raw_response executes and prints without throwing."""
        print(f"\n{Colors.BLUE}[Test 5] Verifying raw response logging...{Colors.RESET}")
        
        headers = httpx.Headers({"content-type": "application/json", "x-request-id": "test-123"})
        self.client._log_raw_response("POST", "http://localhost:4021/api/data", 402, headers, '{"accepts":[]}')
        print(f"{Colors.GREEN}[PASS] Raw response logged without issues{Colors.RESET}")

    def test_06_end_to_end_chat_payment_retry_flow(self):
        """Test complete Agent chat -> 402 -> retry -> 200 + audit flow."""
        print(f"\n{Colors.BLUE}[Test 6] Running end-to-end Chat & Payment Retry flow simulation...{Colors.RESET}")
        
        session_id = "test-session-real-contract"
        
        async def run_flow():
            with patch.object(TrustLedgerClient, 'request_data') as mock_req:
                # 1. First call returns 402
                mock_req.return_value = MagicMock(
                    status="payment_required",
                    request_id="REQ-TEST001",
                    provider_id="premium-weather-api",
                    payment_required=PaymentRequirements(
                        amount=0.01,
                        currency="USDC",
                        price="$0.01",
                        scheme="exact",
                        network="algorand:testnet",
                        pay_to="TEST_RECEIVER",
                        asset_id=10458941,
                        reason="TrustLedger protected API resource"
                    ),
                    raw_response={"status": 402}
                )
                
                # Send chat message
                chat_req = ChatRequest(session_id=session_id, message="Get the latest weather in Mumbai")
                res = await chat(chat_req)
                
                print(f"Chat Response (Step 1): status={res.get('status')} payment={res.get('payment_required')}")
                self.assertEqual(res.get("status"), "payment_required")
                self.assertEqual(res.get("activity_state"), "payment_required")
                self.assertIn("payment_required", res)
                self.assertEqual(res["payment_required"]["price"], "$0.01")
                
                # 2. Retry with payment proof -> returns 200 with settled audit
                mock_req.return_value = MagicMock(
                    status="success",
                    request_id="REQ-TEST001",
                    provider_id="premium-weather-api",
                    data={"message": "TrustLedger protected API response", "city": "Mumbai", "temperature": 31},
                    audit=AuditInfo(
                        audit_id="TXN_AUDIT_ALGORAND_999",
                        transaction_id="TXN_PAYMENT_ALGORAND_888",
                        response_hash="0xabcd1234ef",
                        decision="APPROVED",
                        risk_score=18.0,
                        verified=True,
                        status="AUDIT_COMPLETE"
                    ),
                    raw_response={"status": "success"}
                )
                
                retry_res = await retry_payment(session_id=session_id, payment_proof="PAYMENT_TX_PROOF_123")
                print(f"Retry Response (Step 2): status={retry_res.get('status')} audit={retry_res.get('audit')}")
                
                self.assertEqual(retry_res.get("status"), "success")
                self.assertEqual(retry_res.get("activity_state"), "final")
                self.assertIsNotNone(retry_res.get("audit"))
                self.assertEqual(retry_res["audit"]["audit_id"], "TXN_AUDIT_ALGORAND_999")
                self.assertEqual(retry_res["audit"]["transaction_id"], "TXN_PAYMENT_ALGORAND_888")
                self.assertTrue(retry_res["audit"]["verified"])
                
                print(f"{Colors.GREEN}[PASS] End-to-end Chat -> 402 -> Retry flow passed successfully{Colors.RESET}")

        asyncio.run(run_flow())


if __name__ == "__main__":
    unittest.main(verbosity=2)
