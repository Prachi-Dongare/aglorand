"""Reusable transaction verification helpers for TrustLedger."""

from __future__ import annotations

import base64
import json
import logging
import os
from typing import Any, Dict

from algosdk.v2client.indexer import IndexerClient
from dotenv import load_dotenv

logger = logging.getLogger(__name__)

# Load TrustLedger environment configuration.
load_dotenv(
    dotenv_path=os.path.join(
        os.path.dirname(__file__),
        "..",
        "..",
        ".env",
    )
)

# ------------------------------------------------------------------
# Algorand Testnet Indexer
#
# The Indexer is used for HISTORICAL/CONFIRMED transactions.
# pending_transaction_info() must NOT be used here because the
# audit transaction has already been confirmed.
# ------------------------------------------------------------------

INDEXER_SERVER = os.getenv(
    "INDEXER_SERVER",
    "https://testnet-idx.algonode.cloud",
)

INDEXER_TOKEN = os.getenv(
    "INDEXER_TOKEN",
    "",
)


def get_indexer_client() -> IndexerClient:
    """Create an Algorand Testnet Indexer client."""

    return IndexerClient(
        INDEXER_TOKEN,
        INDEXER_SERVER,
    )


def _decode_audit_note(note: Any) -> Dict[str, Any]:
    """
    Decode the Algorand transaction note into the TrustLedger
    audit-record JSON object.
    """

    if not note:
        raise ValueError("No audit note found in transaction")

    # Algorand Indexer normally returns the note as a base64 string.
    if isinstance(note, str):
        try:
            decoded = base64.b64decode(note).decode("utf-8")
        except Exception as exc:
            raise ValueError(
                f"Unable to decode transaction note: {exc}"
            ) from exc

    elif isinstance(note, bytes):
        try:
            decoded = note.decode("utf-8")
        except Exception as exc:
            raise ValueError(
                f"Unable to decode transaction note bytes: {exc}"
            ) from exc

    else:
        raise ValueError(
            f"Unsupported transaction note type: {type(note).__name__}"
        )

    try:
        audit_record = json.loads(decoded)
    except json.JSONDecodeError as exc:
        raise ValueError(
            f"Transaction note is not valid JSON: {exc}"
        ) from exc

    if not isinstance(audit_record, dict):
        raise ValueError(
            "Decoded transaction note is not a JSON object"
        )

    return audit_record


def verify_transaction(txid: str) -> Dict[str, Any]:
    """
    Retrieve and verify a confirmed TrustLedger audit transaction.

    The audit record is stored inside the Algorand transaction note.
    The Indexer is used because the transaction has already been
    confirmed on-chain.
    """

    try:
        if not txid or not txid.strip():
            raise ValueError("Transaction ID is required")

        txid = txid.strip()

        logger.info(
            "Verifying confirmed Algorand transaction: %s",
            txid,
        )

        indexer = get_indexer_client()

        # ----------------------------------------------------------
        # Look up the confirmed transaction by transaction ID.
        # ----------------------------------------------------------

        response = indexer.transaction(txid)

        if not response:
            raise ValueError(
                "Transaction lookup returned an empty response"
            )

        transaction = response.get("transaction")

        if not transaction:
            raise ValueError(
                "Transaction not found on Algorand Indexer"
            )

        # ----------------------------------------------------------
        # Make sure this is actually a confirmed transaction.
        # ----------------------------------------------------------

        confirmed_round = transaction.get(
            "confirmed-round"
        )

        if confirmed_round is None:
            raise ValueError(
                "Transaction has not been confirmed"
            )

        # ----------------------------------------------------------
        # Read the transaction note.
        #
        # Indexer transaction format:
        #
        # transaction
        #   └── note
        # ----------------------------------------------------------

        note = transaction.get("note")

        if not note:
            raise ValueError(
                "No audit note found in transaction"
            )

        # ----------------------------------------------------------
        # Decode the TrustLedger audit record.
        # ----------------------------------------------------------

        audit_record = _decode_audit_note(note)

        # ----------------------------------------------------------
        # Validate that this is actually a TrustLedger audit record.
        # ----------------------------------------------------------

        required_fields = [
            "request_id",
            "response_hash",
            "payment_txid",
            "decision",
            "risk_score",
            "reason",
        ]

        missing_fields = [
            field
            for field in required_fields
            if field not in audit_record
        ]

        if missing_fields:
            raise ValueError(
                "Transaction note is missing required TrustLedger "
                f"audit fields: {', '.join(missing_fields)}"
            )

        logger.info(
            "Transaction verification successful: %s "
            "(confirmed round %s)",
            txid,
            confirmed_round,
        )

        return {
            "verified": True,
            "txid": txid,
            "confirmed_round": confirmed_round,
            "audit_record": audit_record,
        }

    except Exception as exc:
        logger.exception(
            "Transaction verification failed"
        )

        return {
            "verified": False,
            "error": str(exc),
        }