"""
Mock TrustLedger backend for testing Agent integration.
This simulates the TrustLedger API without requiring the actual backend.
"""

from fastapi import FastAPI, HTTPException, Header
from pydantic import BaseModel
from typing import Optional, Dict, Any
import uuid
from datetime import datetime, timedelta

app = FastAPI(
    title="TrustLedger Mock API",
    description="Mock backend for testing Agent integration",
    version="1.0.0"
)


# Data models
class ProviderList(BaseModel):
    """List of available providers."""
    providers: list


class ProviderRequest(BaseModel):
    """Request to a provider."""
    request_id: str
    agent_wallet: str
    parameters: Dict[str, Any]


class PaymentResponse(BaseModel):
    """Payment required response (402)."""
    amount: float
    currency: str
    reason: str
    payment_url: Optional[str] = None
    expires_at: Optional[str] = None


class AuditRecord(BaseModel):
    """Audit information."""
    audit_id: str
    transaction_id: str
    response_hash: str
    decision: str
    risk_score: float
    verified: bool


class SuccessResponse(BaseModel):
    """Successful provider response."""
    status: str = "success"
    data: Dict[str, Any]
    audit: AuditRecord


# Mock state
payment_states = {}  # Track payment completion per request
blocked_requests = []  # Requests that should be blocked


@app.get("/api/health")
async def health():
    """Health check endpoint."""
    return {"status": "ok", "service": "TrustLedger Mock API"}


@app.get("/api/providers")
async def get_providers():
    """Get list of available providers."""
    return {
        "providers": [
            "premium-weather-api",
            "market-data-api",
            "gpu-compute-api",
            "image-generation-api",
        ]
    }


@app.post("/api/{provider_id}/request")
async def handle_provider_request(
    provider_id: str,
    request: ProviderRequest,
    authorization: Optional[str] = Header(None)
):
    """
    Handle provider request with payment flow simulation.
    
    Scenarios:
    1. No payment proof → Return 402 Payment Required
    2. With payment proof → Return 200 Success
    3. High risk indicator → Return 403 Forbidden
    4. Invalid provider → Return 404 Not Found
    """
    
    # Validate provider exists
    valid_providers = [
        "premium-weather-api",
        "market-data-api",
        "gpu-compute-api",
        "image-generation-api",
    ]
    
    if provider_id not in valid_providers:
        raise HTTPException(
            status_code=404,
            detail={"message": "Provider not found"}
        )
    
    # Check if this request should be blocked
    if request.request_id in blocked_requests:
        raise HTTPException(
            status_code=403,
            detail={
                "message": "Request blocked by risk analysis",
                "reason": "High-risk transaction detected"
            }
        )
    
    # Check for payment proof
    payment_proof = authorization.replace("Bearer ", "") if authorization else None
    
    # If no payment proof, return 402
    if not payment_proof:
        return {
            "amount": 0.02 if provider_id == "premium-weather-api" else 0.05,
            "currency": "USDC",
            "reason": f"Access to {provider_id}",
            "payment_url": "https://payment.trustledger.io/checkout",
            "expires_at": (datetime.utcnow() + timedelta(hours=1)).isoformat()
        }, 402
    
    # If payment proof provided, process the request
    # Generate response data based on provider
    provider_data = generate_provider_response(provider_id, request.parameters)
    
    # Generate audit record
    audit_dict = {
        "audit_id": f"AUDIT-{uuid.uuid4().hex[:12].upper()}",
        "transaction_id": f"TXN-{uuid.uuid4().hex[:12].upper()}",
        "response_hash": f"0x{uuid.uuid4().hex[:32]}",
        "decision": "approved",
        "risk_score": 0.15,
        "verified": True
    }
    
    return {
        "status": "success",
        "data": provider_data,
        "audit": audit_dict
    }


def generate_provider_response(provider_id: str, parameters: Dict[str, Any]) -> Dict[str, Any]:
    """Generate mock response data based on provider type."""
    
    if provider_id == "premium-weather-api":
        city = parameters.get("city", "Unknown")
        return {
            "location": city,
            "temperature": "28°C",
            "condition": "Partly Cloudy",
            "humidity": "65%",
            "wind_speed": "12 km/h",
            "forecast": "Clear skies expected tomorrow"
        }
    
    elif provider_id == "market-data-api":
        return {
            "symbol": "BTC",
            "current_price": 42350.50,
            "24h_change": 2.45,
            "market_cap": 850000000000,
            "trading_volume": 25000000000,
            "timestamp": datetime.utcnow().isoformat()
        }
    
    elif provider_id == "gpu-compute-api":
        return {
            "task_id": f"TASK-{uuid.uuid4().hex[:8]}",
            "status": "completed",
            "computation_time_ms": 2345,
            "result_hash": f"0x{uuid.uuid4().hex[:32]}",
            "resource_units_used": 125
        }
    
    elif provider_id == "image-generation-api":
        return {
            "image_id": f"IMG-{uuid.uuid4().hex[:12]}",
            "status": "generated",
            "format": "jpg",
            "size": "1024x1024",
            "model": "stable-diffusion-v3",
            "processing_time_ms": 4567
        }
    
    return {"status": "unknown"}


@app.post("/api/payment/confirm/{request_id}")
async def confirm_payment(request_id: str):
    """Mark a payment as confirmed."""
    payment_states[request_id] = "confirmed"
    return {"status": "payment_confirmed", "request_id": request_id}


@app.post("/api/block/{request_id}")
async def block_request(request_id: str):
    """Mark a request as blocked (for testing)."""
    blocked_requests.append(request_id)
    return {"status": "request_blocked", "request_id": request_id}


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=4021)
