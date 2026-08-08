"""Reusable audit-record storage helpers for TrustLedger."""

from __future__ import annotations

import json
import logging
import os
from typing import Any, Dict

from dotenv import load_dotenv

from app.blockchain.transaction import send_payment

load_dotenv(dotenv_path=os.path.join(os.path.dirname(__file__), "..", "..", ".env"))

logger = logging.getLogger(__name__)


def create_audit_record(
    request_id: str,
    response_hash: str,
    payment_txid: str,
    decision: str,
    risk_score: int,
    reason: str,
) -> Dict[str, Any]:
    """Build an audit record payload for blockchain storage."""
    return {
        "request_id": request_id,
        "response_hash": response_hash,
        "payment_txid": payment_txid,
        "decision": decision,
        "risk_score": risk_score,
        "reason": reason,
    }


def encode_audit_record(audit_record: Dict[str, Any]) -> bytes:
    """Serialize an audit record to UTF-8 bytes for Algorand transaction notes."""
    return json.dumps(audit_record).encode("utf-8")


def store_audit_record(
    request_id: str,
    response_hash: str,
    payment_txid: str,
    decision: str,
    risk_score: int,
    reason: str,
) -> Dict[str, Any]:
    """Store an audit record on-chain by sending a self-payment with a note."""
    try:
        audit_record = create_audit_record(
            request_id=request_id,
            response_hash=response_hash,
            payment_txid=payment_txid,
            decision=decision,
            risk_score=risk_score,
            reason=reason,
        )
        encoded_note = encode_audit_record(audit_record)

        if len(encoded_note) > 1024:
            raise ValueError("audit record note must be 1024 bytes or fewer")

        sender = os.getenv("ALGORAND_ADDRESS")
        if not sender:
            raise ValueError("ALGORAND_ADDRESS is not configured")

        payment_result = send_payment(
            receiver=sender,
            amount_microalgos=0,
            note=encoded_note,
        )

        if not payment_result.get("success"):
            raise RuntimeError(payment_result.get("error", "Payment submission failed"))

        return {
            "success": True,
            "audit_txid": payment_result.get("txid"),
            "confirmed_round": payment_result.get("confirmed_round"),
            "audit_record": audit_record,
        }
    except Exception as exc:
        logger.exception("Failed to store audit record")
        return {
            "success": False,
            "error": str(exc),
        }
