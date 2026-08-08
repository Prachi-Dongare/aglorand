"""Pydantic models for TrustLedger payment, audit, verification, and wallet responses."""

from __future__ import annotations

import json
from typing import Literal, Optional

from algosdk import encoding
from pydantic import BaseModel, Field, field_validator, model_validator


class PaymentRequest(BaseModel):
    """Request payload for sending a payment."""

    receiver: str = Field(..., description="Receiver wallet address")
    amount_microalgos: int = Field(..., description="Payment amount in microalgos")
    note: Optional[str] = Field(default=None, description="Optional note to include with the payment")

    @field_validator("receiver")
    @classmethod
    def validate_receiver(cls, value: str) -> str:
        if not encoding.is_valid_address(value):
            raise ValueError("receiver must be a valid Algorand address")
        return value

    @field_validator("amount_microalgos")
    @classmethod
    def validate_amount_microalgos(cls, value: int) -> int:
        if value <= 0:
            raise ValueError("amount_microalgos must be greater than 0")
        return value

    @field_validator("note")
    @classmethod
    def validate_note(cls, value: Optional[str]) -> Optional[str]:
        if value is None:
            return value
        encoded = value.encode("utf-8")
        if len(encoded) > 1024:
            raise ValueError("note must be 1024 bytes or fewer when UTF-8 encoded")
        return value


class PaymentResponse(BaseModel):
    """Response payload returned after a payment is processed."""

    success: bool = Field(..., description="Whether the payment succeeded")
    txid: str = Field(..., description="Algorand transaction ID")
    confirmed_round: int = Field(..., description="Confirmed round of the transaction")
    sender: str = Field(..., description="Sender wallet address")
    receiver: str = Field(..., description="Receiver wallet address")
    amount: int = Field(..., description="Payment amount in microalgos")
    fee: int = Field(..., description="Transaction fee in microalgos")


class AuditRequest(BaseModel):
    """Request payload for storing an audit record."""

    request_id: str = Field(..., description="Unique identifier for the request")
    response_hash: str = Field(..., description="Hash of the response payload")
    payment_txid: str = Field(..., description="Associated payment transaction ID")
    decision: Literal["APPROVED", "REJECTED"] = Field(..., description="Decision made for the request")
    risk_score: int = Field(..., description="Risk score assigned to the request")
    reason: str = Field(..., description="Reason for the decision")

    @field_validator("request_id", mode="before")
    @classmethod
    def validate_request_id(cls, value: str) -> str:
        if not isinstance(value, str):
            raise ValueError("request_id must be a string")
        value = value.strip()
        if not value:
            raise ValueError("request_id must not be empty")
        if len(value) > 256:
            raise ValueError("request_id must be 256 characters or fewer")
        return value

    @field_validator("response_hash", mode="before")
    @classmethod
    def validate_response_hash(cls, value: str) -> str:
        if not isinstance(value, str):
            raise ValueError("response_hash must be a string")
        value = value.strip()
        if not value:
            raise ValueError("response_hash must not be empty")
        if len(value) > 512:
            raise ValueError("response_hash must be 512 characters or fewer")
        return value

    @field_validator("payment_txid", mode="before")
    @classmethod
    def validate_payment_txid(cls, value: str) -> str:
        if not isinstance(value, str):
            raise ValueError("payment_txid must be a string")
        value = value.strip()
        if not value:
            raise ValueError("payment_txid must not be empty")
        if len(value) != 52:
            raise ValueError("payment_txid must be a valid Algorand transaction ID")
        return value

    @field_validator("risk_score")
    @classmethod
    def validate_risk_score(cls, value: int) -> int:
        if not isinstance(value, int):
            raise ValueError("risk_score must be an integer")
        if value < 0 or value > 100:
            raise ValueError("risk_score must be between 0 and 100")
        return value

    @field_validator("reason", mode="before")
    @classmethod
    def validate_reason(cls, value: str) -> str:
        if not isinstance(value, str):
            raise ValueError("reason must be a string")
        value = value.strip()
        if not value:
            raise ValueError("reason must not be empty")
        if len(value) > 512:
            raise ValueError("reason must be 512 characters or fewer")
        return value

    @model_validator(mode="after")
    def validate_note_size(self) -> "AuditRequest":
        payload = {
            "request_id": self.request_id,
            "response_hash": self.response_hash,
            "payment_txid": self.payment_txid,
            "decision": self.decision,
            "risk_score": self.risk_score,
            "reason": self.reason,
        }
        encoded = json.dumps(payload).encode("utf-8")
        if len(encoded) > 1024:
            raise ValueError("audit record must be 1024 bytes or fewer when UTF-8 encoded")
        return self


class AuditResponse(BaseModel):
    """Response payload returned after an audit record is stored."""

    success: bool = Field(..., description="Whether the audit record was stored successfully")
    audit_txid: str = Field(..., description="Transaction ID of the audit storage transaction")
    confirmed_round: int = Field(..., description="Confirmed round of the audit transaction")


class VerificationResponse(BaseModel):
    """Response payload returned after transaction verification."""

    verified: bool = Field(..., description="Whether the transaction was verified")
    confirmed_round: Optional[int] = Field(default=None, description="Confirmed round if available")
    audit_record: Optional[dict] = Field(default=None, description="Decoded audit record payload")
    error: Optional[str] = Field(default=None, description="Error message if verification failed")


class WalletResponse(BaseModel):
    """Response payload for wallet balance information."""

    address: str = Field(..., description="Wallet address")
    balance_microalgos: int = Field(..., description="Wallet balance in microalgos")
    balance_algo: float = Field(..., description="Wallet balance in ALGO")
