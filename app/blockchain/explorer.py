"""Reusable explorer URL helpers for Algorand Testnet."""

from __future__ import annotations

TESTNET_EXPLORER_BASE_URL = "https://lora.algokit.io/testnet"


def get_transaction_url(txid: str) -> str:
    """Return the Algorand Testnet transaction explorer URL."""
    return f"{TESTNET_EXPLORER_BASE_URL}/transaction/{txid}"


def get_account_url(address: str) -> str:
    """Return the Algorand Testnet account explorer URL."""
    return f"{TESTNET_EXPLORER_BASE_URL}/address/{address}"


def get_network_name() -> str:
    """Return the network label used by the project."""
    return "Algorand Testnet"
