"""Reusable transaction helpers for TrustLedger."""

from __future__ import annotations

import logging
import os
from typing import Any, Dict, Optional

from algosdk import mnemonic
from algosdk.transaction import PaymentTxn, wait_for_confirmation
from dotenv import load_dotenv

from app.blockchain.client import get_algod_client

load_dotenv(dotenv_path=os.path.join(os.path.dirname(__file__), "..", "..", ".env"))

logger = logging.getLogger(__name__)


def create_payment_transaction(
    receiver: str,
    amount_microalgos: int,
    note: Optional[bytes] = None,
) -> Dict[str, Any]:
    """Build a payment transaction using the configured sender account."""
    try:
        sender = os.getenv("ALGORAND_ADDRESS")
        if not sender:
            raise ValueError("ALGORAND_ADDRESS is not configured")
        if amount_microalgos < 0:
            raise ValueError("amount_microalgos cannot be negative")

        if note is not None and len(note) > 1024:
            raise ValueError("note must be 1024 bytes or fewer")

        client = get_algod_client()
        params = client.suggested_params()
        params.flat_fee = True
        params.fee = 1000

        transaction = PaymentTxn(
            sender=sender,
            receiver=receiver,
            amt=amount_microalgos,
            note=note,
            sp=params,
        )

        return {
            "success": True,
            "transaction": transaction,
            "sender": sender,
            "receiver": receiver,
            "amount_microalgos": amount_microalgos,
            "note": note,
        }
    except Exception as exc:
        logger.exception("Failed to create payment transaction")
        return {
            "success": False,
            "error": str(exc),
        }


def sign_transaction(transaction: Any) -> Dict[str, Any]:
    """Sign a transaction with the configured mnemonic."""
    try:
        mnemonic_phrase = os.getenv("ALGORAND_MNEMONIC")
        if not mnemonic_phrase:
            raise ValueError("ALGORAND_MNEMONIC is not configured")

        private_key = mnemonic.to_private_key(mnemonic_phrase)
        signed_transaction = transaction.sign(private_key)

        return {
            "success": True,
            "signed_transaction": signed_transaction,
        }
    except Exception as exc:
        logger.exception("Failed to sign transaction")
        return {
            "success": False,
            "error": str(exc),
        }


def broadcast_transaction(signed_transaction: Any) -> Dict[str, Any]:
    """Broadcast a signed transaction to the Algorand network."""
    try:
        client = get_algod_client()
        txid = client.send_transaction(signed_transaction)

        return {
            "success": True,
            "txid": txid,
        }
    except Exception as exc:
        logger.exception("Failed to broadcast transaction")
        return {
            "success": False,
            "error": str(exc),
        }


def wait_for_transaction(txid: str) -> Dict[str, Any]:
    """Wait for a transaction to be confirmed and return confirmation details."""
    try:
        client = get_algod_client()
        confirmation = wait_for_confirmation(client, txid)
        return {
            "success": True,
            "txid": txid,
            "confirmed_round": confirmation.get("confirmed-round"),
        }
    except Exception as exc:
        logger.exception("Failed waiting for transaction confirmation")
        return {
            "success": False,
            "error": str(exc),
        }


def send_payment(
    receiver: str,
    amount_microalgos: int,
    note: Optional[bytes] = None,
) -> Dict[str, Any]:
    """Create, sign, broadcast, and confirm a payment transaction."""
    try:
        built_tx = create_payment_transaction(receiver, amount_microalgos, note)
        if not built_tx.get("success"):
            raise RuntimeError(built_tx.get("error", "Failed to build transaction"))

        signed_tx = sign_transaction(built_tx["transaction"])
        if not signed_tx.get("success"):
            raise RuntimeError(signed_tx.get("error", "Failed to sign transaction"))

        broadcasted = broadcast_transaction(signed_tx["signed_transaction"])
        if not broadcasted.get("success"):
            raise RuntimeError(broadcasted.get("error", "Failed to broadcast transaction"))

        confirmed = wait_for_transaction(broadcasted["txid"])
        if not confirmed.get("success"):
            raise RuntimeError(confirmed.get("error", "Failed to confirm transaction"))

        return {
            "success": True,
            "txid": broadcasted["txid"],
            "confirmed_round": confirmed.get("confirmed_round"),
            "fee": 1000,
            "sender": built_tx.get("sender"),
            "receiver": receiver,
            "amount": amount_microalgos,
        }
    except Exception as exc:
        logger.exception("Payment submission failed")
        return {
            "success": False,
            "error": str(exc),
        }
