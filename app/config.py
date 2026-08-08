"""Configuration helpers for TrustLedger."""

from __future__ import annotations

import os
from pathlib import Path

from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent.parent
ENV_PATH = BASE_DIR / "backend" / ".env"
load_dotenv(dotenv_path=ENV_PATH)

REQUIRED_ALGORAND_CONFIG = ("ALGORAND_ADDRESS", "ALGORAND_MNEMONIC", "ALGOD_SERVER")


def _get_env_var(name: str, required: bool = False) -> str:
    value = os.getenv(name, "")
    if required and not value:
        raise EnvironmentError(f"Required environment variable {name} is missing")
    return value


def validate_algorand_config() -> None:
    missing = [name for name in REQUIRED_ALGORAND_CONFIG if not os.getenv(name)]
    if missing:
        raise EnvironmentError(
            "Missing required Algorand configuration: " + ", ".join(missing)
        )


def get_algorand_address() -> str:
    return _get_env_var("ALGORAND_ADDRESS", required=True)


def get_algorand_mnemonic() -> str:
    return _get_env_var("ALGORAND_MNEMONIC", required=True)


def get_algod_server() -> str:
    return _get_env_var("ALGOD_SERVER", required=True)


def get_algod_token() -> str:
    return os.getenv("ALGOD_TOKEN", "")
