"""Reusable wallet helpers for TrustLedger."""

from __future__ import annotations

from typing import Any, Dict, Optional

from algosdk import account, mnemonic

from app.blockchain.client import get_algod_client
from app.config import get_algorand_address


def get_wallet_balance(address: Optional[str] = None) -> Dict[str, Any]:
    """Return wallet balance information for the configured or provided address."""
    try:
        target_address = address or get_algorand_address()

        client = get_algod_client()
        account_info = client.account_info(target_address)
        balance_microalgos = account_info.get("amount", 0)
        balance_algos = balance_microalgos / 1_000_000

        return {
            "success": True,
            "address": target_address,
            "balance_microalgos": balance_microalgos,
            "balance_algos": balance_algos,
            "status": "active",
        }
    except Exception as exc:
        return {
            "address": address or "",
            "balance_microalgos": 0,
            "balance_algos": 0.0,
            "status": "error",
            "error": str(exc),
        }


def create_wallet(include_secrets: bool = False) -> Dict[str, Any]:
    """Create a new Algorand wallet.

    By default, return only the public address. Secrets are returned only
    when include_secrets=True for internal consumers.
    """
    try:
        private_key, address = account.generate_account()
        mnemonic_phrase = mnemonic.from_private_key(private_key)

        result = {
            "address": address,
        }
        if include_secrets:
            result.update(
                {
                    "private_key": private_key,
                    "mnemonic": mnemonic_phrase,
                }
            )

        return result
    except Exception as exc:
        return {
            "address": "",
            "error": str(exc),
        }
