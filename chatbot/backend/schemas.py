"""
Pydantic schemas for request/response validation.
"""

from pydantic import BaseModel, Field
from typing import Optional, Dict, Any, List


class ChatRequest(BaseModel):
    """Request schema for chat endpoint."""
    session_id: str = Field(..., description="Unique session identifier")
    message: str = Field(..., description="Natural language message from user")


class IntentResult(BaseModel):
    """Result of intent detection."""
    intent: str = Field(..., description="Detected intent from message")
    provider_id: str = Field(..., description="Provider identifier for the intent")
    parameters: Dict[str, Any] = Field(default_factory=dict, description="Extracted parameters")
    original_message: str = Field(..., description="Original user message")


class AuditInfo(BaseModel):
    """Audit information from TrustLedger."""
    audit_id: str = Field(..., description="Audit identifier or transaction ID")
    transaction_id: str = Field(..., description="Blockchain payment transaction ID")
    response_hash: str = Field(..., description="Cryptographic SHA-256 hash of response data")
    decision: str = Field(..., description="Risk decision (e.g., APPROVED, BLOCKED)")
    risk_score: float = Field(..., description="Risk score (0-100 or 0-1)")
    verified: bool = Field(..., description="Whether audit is cryptographically verified")
    request_id: Optional[str] = Field(None, description="Request identifier")
    payment_tx_id: Optional[str] = Field(None, description="Payment transaction ID")
    audit_tx_id: Optional[str] = Field(None, description="Audit transaction ID")
    confidence: Optional[float] = Field(None, description="Decision confidence")
    reason: Optional[str] = Field(None, description="Decision explanation")
    wallet: Optional[str] = Field(None, description="Client wallet address")
    service: Optional[str] = Field(None, description="Service name")
    amount: Optional[str] = Field(None, description="Amount paid")
    timestamp: Optional[str] = Field(None, description="Timestamp")
    status: Optional[str] = Field(None, description="Audit status")


class PaymentInfo(BaseModel):
    """Payment information for x402 flow."""
    amount: Optional[float] = Field(None, description="Payment amount")
    currency: Optional[str] = Field(None, description="Payment currency (e.g. USDC)")
    price: Optional[str] = Field(None, description="Price string (e.g. $0.01)")
    scheme: Optional[str] = Field(None, description="x402 payment scheme")
    network: Optional[str] = Field(None, description="Network CAIP-2 identifier")
    pay_to: Optional[str] = Field(None, description="PayTo wallet address")
    asset_id: Optional[int] = Field(None, description="ASA asset ID for USDC")
    reason: Optional[str] = Field(None, description="Reason for payment")
    payment_url: Optional[str] = Field(None, description="Payment processing URL")
    expires_at: Optional[str] = Field(None, description="Payment expiration time")


class ChatResponse(BaseModel):
    """Response schema for chat endpoint."""
    request_id: str = Field(..., description="Unique request identifier")
    status: str = Field(..., description="Status of the request")
    activity_state: str = Field(..., description="Current workflow state")
    intent: str = Field(..., description="Detected intent")
    provider: str = Field(..., description="Matched provider")
    parameters: Dict[str, Any] = Field(default_factory=dict, description="Extracted parameters")
    session_id: str = Field(..., description="Session identifier")
    message: Optional[str] = Field(None, description="Optional additional message")
    data: Optional[Dict[str, Any]] = Field(None, description="Provider response data")
    audit: Optional[AuditInfo] = Field(None, description="Audit information")
    payment_required: Optional[PaymentInfo] = Field(None, description="Payment requirements")
    error: Optional[str] = Field(None, description="Error message if any")


class ActivityUpdate(BaseModel):
    """Activity update for the frontend."""
    request_id: str = Field(..., description="Request identifier")
    session_id: str = Field(..., description="Session identifier")
    state: str = Field(..., description="Current activity state")
    message: Optional[str] = Field(None, description="State-specific message")
    timestamp: str = Field(..., description="When this state was reached")


class HealthResponse(BaseModel):
    """Response schema for health check."""
    status: str = Field(..., description="Service status")
    service: Optional[str] = Field(None, description="Service name")
    version: Optional[str] = Field(None, description="Service version")
    trustledger_connected: Optional[bool] = Field(None, description="TrustLedger connection status")
    trustledger_url: Optional[str] = Field(None, description="TrustLedger base URL")


class ErrorResponse(BaseModel):
    """Response schema for errors."""
    request_id: str = Field(..., description="Unique request identifier")
    status: str = Field(..., description="Error status")
    error: str = Field(..., description="Error message")
    message: Optional[str] = Field(None, description="Additional error details")

