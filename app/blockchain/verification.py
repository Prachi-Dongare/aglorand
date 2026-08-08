"""Reusable transaction verification helpers for TrustLedger."""

from __future__ import annotations

import base64
import json
import logging
from typing import Any, Dict

from app.blockchain.client import get_algod_client

logger = logging.getLogger(__name__)


def verify_transaction(txid: str) -> Dict[str, Any]:
    """Retrieve and decode the audit payload stored in a transaction note."""
    try:
        client = get_algod_client()
        txn = client.pending_transaction_info(txid)

        if not txn:
            raise ValueError("Transaction not found")

        confirmed_round = txn.get("confirmed-round")
        if "txn" not in txn:
            raise ValueError("Transaction data not found")

        note = txn["txn"]["txn"].get("note")
        if not note:
            raise ValueError("No audit note found")

        decoded_note = base64.b64decode(note).decode("utf-8")
        audit_record = json.loads(decoded_note)

        return {
            "verified": True,
            "txid": txid,
            "confirmed_round": confirmed_round,
            "audit_record": audit_record,
        }
    except Exception as exc:
        logger.exception("Transaction verification failed")
        return {
            "verified": False,
            "error": str(exc),
        }
