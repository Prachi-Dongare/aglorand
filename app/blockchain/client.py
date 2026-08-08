"""Shared Algorand client configuration for TrustLedger."""

from __future__ import annotations

from typing import Optional

from algosdk.v2client import algod

from app.config import get_algod_server, get_algod_token, validate_algorand_config


class AlgorandClient:
    """Singleton-style wrapper around the Algorand Algod client."""

    _instance: Optional["AlgorandClient"] = None

    def __new__(cls, *args, **kwargs) -> "AlgorandClient":
        if cls._instance is None:
            cls._instance = super().__new__(cls)
        return cls._instance

    def __init__(self) -> None:
        if getattr(self, "_initialized", False):
            return

        self._initialized = True
        validate_algorand_config()
        self._client = algod.AlgodClient(
            get_algod_token(),
            get_algod_server(),
        )

    @property
    def client(self) -> algod.AlgodClient:
        """Return the shared Algod client instance."""
        return self._client


def get_algod_client() -> algod.AlgodClient:
    """Return the shared Algod client for blockchain operations."""
    return AlgorandClient().client
