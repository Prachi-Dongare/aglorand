"""FastAPI application entry point for TrustLedger AI."""

from __future__ import annotations

import logging

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.blockchain_routes import router as blockchain_router
from app.config import validate_algorand_config

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

app = FastAPI(
    title="TrustLedger AI Blockchain API",
    description="Blockchain backend for TrustLedger AI",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost", "http://127.0.0.1", "http://localhost:3000", "http://127.0.0.1:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(blockchain_router)


@app.get("/", tags=["root"])
def read_root() -> dict[str, str]:
    """Return the API welcome payload."""
    return {
        "message": "TrustLedger AI Blockchain API",
        "status": "running",
        "network": "Algorand Testnet",
    }


@app.on_event("startup")
def startup_event() -> None:
    """Validate configuration and log application startup information."""
    validate_algorand_config()
    logger.info("TrustLedger AI Blockchain API started")
