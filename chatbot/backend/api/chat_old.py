"""
Chat API endpoints with TrustLedger integration.
"""

from fastapi import APIRouter, HTTPException
import uuid
from datetime import datetime
import json

from schemas import ChatRequest, ChatResponse, ActivityUpdate, AuditInfo, PaymentInfo
from services.nlp import NLPService
from services.trustledger import (
    TrustLedgerClient,
    PaymentService,
    AgentActivityState
)

router = APIRouter()

# Initialize services
nlp_service = NLPService()
trustledger_client = TrustLedgerClient()
payment_service = PaymentService()

# In-memory session storage
sessions = {}
# Track activity for sessions
session_activities = {}


def generate_request_id() -> str:
    """Generate unique request ID."""
    return f"REQ-{uuid.uuid4().hex[:8].upper()}"


def make_response(
    request_id: str,
    status: str,
    activity_state: str,
    intent: str,
    provider: str,
    session_id: str,
    parameters: dict = None,
    data: dict = None,
    audit: dict = None,
    payment_required: dict = None,
    error: str = None,
    message: str = None
) -> dict:
    """Helper to create response dictionaries."""
    response = {
        "request_id": request_id,
        "status": status,
        "activity_state": activity_state,
        "intent": intent,
        "provider": provider,
        "session_id": session_id,
        "parameters": parameters or {}
    }
    
    if data is not None:
        response["data"] = data
    if audit is not None:
        response["audit"] = audit
    if payment_required is not None:
        response["payment_required"] = payment_required
    if error is not None:
        response["error"] = error
    if message is not None:
        response["message"] = message
    
    return response


def record_activity(
    session_id: str,
    request_id: str,
    state: str,
    message: str = None
):
    """Record activity state for session."""
    if session_id not in session_activities:
        session_activities[session_id] = []
    
    activity = {
        "request_id": request_id,
        "state": state,
        "message": message,
        "timestamp": datetime.now().isoformat()
    }
    session_activities[session_id].append(activity)


@router.post("/chat")
async def chat(request: ChatRequest):
    """
    Process chat message with TrustLedger integration.
    
    Flow:
    1. Detect intent from message
    2. Validate provider with TrustLedger
    3. Request provider through TrustLedger
    4. Handle payment if required
    5. Return results with audit info
    
    Args:
        request: ChatRequest with session_id and message
        
    Returns:
        ChatResponse with complete flow results
    """
    try:
        # Generate unique request ID
        request_id = generate_request_id()
        session_id = request.session_id
        
        # Initialize session if needed
        if session_id not in sessions:
            sessions[session_id] = {
                "created_at": datetime.now().isoformat(),
                "messages": []
            }
        
        # Step 1: Thinking
        record_activity(session_id, request_id, AgentActivityState.THINKING.value)
        
        # Step 2: Detect intent with NLP
        intent_match = nlp_service.detect_intent(request.message)
        
        # Step 3: Provider selected
        record_activity(
            session_id,
            request_id,
            AgentActivityState.PROVIDER_SELECTED.value,
            f"Selected provider: {intent_match.provider_id}"
        )
        
        # Step 4: Validate provider with TrustLedger
        try:
            providers_data = await trustledger_client.get_providers()
            available_providers = providers_data.get("providers", [])
            
            if not trustledger_client.validate_provider(
                intent_match.provider_id,
                available_providers
            ):
                # Provider not found, return error
                record_activity(
                    session_id,
                    request_id,
                    AgentActivityState.ERROR.value,
                    f"Provider not found: {intent_match.provider_id}"
                )
                
                return ChatResponse(
                    request_id=request_id,
                    status="error",
                    activity_state=AgentActivityState.ERROR.value,
                    intent=intent_match.intent,
                    provider=intent_match.provider_id,
                    parameters=intent_match.parameters,
                    session_id=session_id,
                    error=f"Provider not found in TrustLedger"
                )
        
        except Exception as e:
            record_activity(
                session_id,
                request_id,
                AgentActivityState.ERROR.value,
                f"Failed to validate provider: {str(e)}"
            )
            
            return ChatResponse(
                request_id=request_id,
                status="error",
                activity_state=AgentActivityState.ERROR.value,
                intent=intent_match.intent,
                provider=intent_match.provider_id,
                parameters=intent_match.parameters,
                session_id=session_id,
                error=str(e)
            )
        
        # Step 5: Risk check
        record_activity(
            session_id,
            request_id,
            AgentActivityState.RISK_CHECK.value,
            "Running risk analysis"
        )
        
        # Step 6: Make TrustLedger request
        trustledger_response = await trustledger_client.request_provider(
            request_id=request_id,
            provider_id=intent_match.provider_id,
            parameters=intent_match.parameters
        )
        
        # Handle payment required (402)
        if trustledger_response.status == "payment_required":
            record_activity(
                session_id,
                request_id,
                AgentActivityState.PAYMENT_REQUIRED.value,
                f"Payment required: {trustledger_response.payment_required}"
            )
            
            payment_reqs = payment_service.extract_payment_requirements(
                trustledger_response.payment_required or {}
            )
            
            payment_message = payment_service.format_payment_message(payment_reqs)
            
            # Store request for later retry after payment
            sessions[session_id]["messages"].append({
                "request_id": request_id,
                "timestamp": datetime.now().isoformat(),
                "message": request.message,
                "intent": intent_match.intent,
                "provider": intent_match.provider_id,
                "status": "payment_pending",
                "payment_required": payment_reqs
            })
            
            return ChatResponse(
                request_id=request_id,
                status="payment_required",
                activity_state=AgentActivityState.PAYMENT_REQUIRED.value,
                intent=intent_match.intent,
                provider=intent_match.provider_id,
                parameters=intent_match.parameters,
                session_id=session_id,
                message=payment_message,
                payment_required=PaymentInfo(
                    amount=payment_reqs.get("amount"),
                    currency=payment_reqs.get("currency"),
                    reason=payment_reqs.get("reason"),
                    payment_url=payment_reqs.get("payment_url"),
                    expires_at=payment_reqs.get("expires_at")
                )
            )
        
        # Handle blocked by risk (403)
        if trustledger_response.status == "blocked":
            record_activity(
                session_id,
                request_id,
                AgentActivityState.ERROR.value,
                f"Blocked by risk analysis: {trustledger_response.error}"
            )
            
            sessions[session_id]["messages"].append({
                "request_id": request_id,
                "timestamp": datetime.now().isoformat(),
                "message": request.message,
                "intent": intent_match.intent,
                "provider": intent_match.provider_id,
                "status": "blocked",
                "error": trustledger_response.error
            })
            
            return ChatResponse(
                request_id=request_id,
                status="blocked",
                activity_state=AgentActivityState.ERROR.value,
                intent=intent_match.intent,
                provider=intent_match.provider_id,
                parameters=intent_match.parameters,
                session_id=session_id,
                error=trustledger_response.error or "Request blocked by risk analysis"
            )
        
        # Handle error
        if trustledger_response.status == "error":
            record_activity(
                session_id,
                request_id,
                AgentActivityState.ERROR.value,
                f"TrustLedger error: {trustledger_response.error}"
            )
            
            sessions[session_id]["messages"].append({
                "request_id": request_id,
                "timestamp": datetime.now().isoformat(),
                "message": request.message,
                "intent": intent_match.intent,
                "provider": intent_match.provider_id,
                "status": "error",
                "error": trustledger_response.error
            })
            
            return ChatResponse(
                request_id=request_id,
                status="error",
                activity_state=AgentActivityState.ERROR.value,
                intent=intent_match.intent,
                provider=intent_match.provider_id,
                parameters=intent_match.parameters,
                session_id=session_id,
                error=trustledger_response.error
            )
        
        # Step 7: Success - audited
        record_activity(
            session_id,
            request_id,
            AgentActivityState.AUDITED.value,
            "Audit completed"
        )
        
        # Step 8: Final response
        record_activity(
            session_id,
            request_id,
            AgentActivityState.FINAL.value,
            "Request completed"
        )
        
        # Store successful message
        sessions[session_id]["messages"].append({
            "request_id": request_id,
            "timestamp": datetime.now().isoformat(),
            "message": request.message,
            "intent": intent_match.intent,
            "provider": intent_match.provider_id,
            "status": "success",
            "data": trustledger_response.data,
            "audit": trustledger_response.audit
        })
        
        # Convert audit to schema format
        audit_schema = None
        if trustledger_response.audit:
            audit_schema = AuditInfo(
                audit_id=trustledger_response.audit.audit_id,
                transaction_id=trustledger_response.audit.transaction_id,
                response_hash=trustledger_response.audit.response_hash,
                decision=trustledger_response.audit.decision,
                risk_score=trustledger_response.audit.risk_score,
                verified=trustledger_response.audit.verified
            )
        
        return ChatResponse(
            request_id=request_id,
            status="success",
            activity_state=AgentActivityState.FINAL.value,
            intent=intent_match.intent,
            provider=intent_match.provider_id,
            parameters=intent_match.parameters,
            session_id=session_id,
            data=trustledger_response.data,
            audit=audit_schema,
            message="Request completed successfully"
        )
    
    except Exception as e:
        try:
            request_id = f"REQ-{uuid.uuid4().hex[:8].upper()}"
            session_id = request.session_id if request else "unknown"
            
            record_activity(
                session_id,
                request_id,
                AgentActivityState.ERROR.value,
                f"Internal error: {str(e)}"
            )
            
            # Return as dict to avoid validation issues
            return {
                "request_id": request_id,
                "status": "error",
                "activity_state": AgentActivityState.ERROR.value,
                "intent": "unknown",
                "provider": "unknown",
                "parameters": {},
                "session_id": session_id,
                "error": f"Internal server error: {str(e)}"
            }
        except Exception as inner_e:
            raise HTTPException(
                status_code=500,
                detail={
                    "error": "Critical server error",
                    "message": str(inner_e)
                }
            )


@router.get("/sessions/{session_id}")
async def get_session(session_id: str):
    """
    Get session details including message history and activities.
    
    Args:
        session_id: Session identifier
        
    Returns:
        Session details with message history and activity timeline
    """
    if session_id not in sessions:
        raise HTTPException(
            status_code=404,
            detail={
                "status": "error",
                "error": "Session not found"
            }
        )
    
    return {
        "session_id": session_id,
        "session": sessions[session_id],
        "activities": session_activities.get(session_id, [])
    }


@router.post("/sessions/{session_id}/retry")
async def retry_payment(session_id: str, payment_proof: str = None):
    """
    Retry a payment-required request after payment completion.
    
    Args:
        session_id: Session identifier
        payment_proof: x402 payment proof/authorization
        
    Returns:
        ChatResponse after payment retry
    """
    if session_id not in sessions:
        raise HTTPException(
            status_code=404,
            detail={"status": "error", "error": "Session not found"}
        )
    
    # Find the last payment_pending message
    last_pending = None
    for msg in reversed(sessions[session_id].get("messages", [])):
        if msg.get("status") == "payment_pending":
            last_pending = msg
            break
    
    if not last_pending:
        raise HTTPException(
            status_code=400,
            detail={"status": "error", "error": "No pending payment found"}
        )
    
    try:
        request_id = last_pending["request_id"]
        provider_id = last_pending["provider"]
        parameters = last_pending.get("parameters", {})
        
        # Update activity to payment authorizing
        record_activity(
            session_id,
            request_id,
            AgentActivityState.PAYMENT_AUTHORIZING.value,
            "Authorizing payment"
        )
        
        # Retry request with payment proof
        trustledger_response = await trustledger_client.request_provider(
            request_id=request_id,
            provider_id=provider_id,
            parameters=parameters,
            payment_proof=payment_proof
        )
        
        if trustledger_response.status == "success":
            record_activity(
                session_id,
                request_id,
                AgentActivityState.PAID.value,
                "Payment authorized"
            )
            
            record_activity(
                session_id,
                request_id,
                AgentActivityState.AUDITED.value,
                "Audit completed"
            )
            
            record_activity(
                session_id,
                request_id,
                AgentActivityState.FINAL.value,
                "Request completed"
            )
            
            audit_schema = None
            if trustledger_response.audit:
                audit_schema = AuditInfo(
                    audit_id=trustledger_response.audit.audit_id,
                    transaction_id=trustledger_response.audit.transaction_id,
                    response_hash=trustledger_response.audit.response_hash,
                    decision=trustledger_response.audit.decision,
                    risk_score=trustledger_response.audit.risk_score,
                    verified=trustledger_response.audit.verified
                )
            
            return ChatResponse(
                request_id=request_id,
                status="success",
                activity_state=AgentActivityState.FINAL.value,
                intent=last_pending["intent"],
                provider=provider_id,
                parameters=parameters,
                session_id=session_id,
                data=trustledger_response.data,
                audit=audit_schema,
                message="Payment completed and request fulfilled"
            )
        else:
            return ChatResponse(
                request_id=request_id,
                status=trustledger_response.status,
                activity_state=AgentActivityState.ERROR.value,
                intent=last_pending["intent"],
                provider=provider_id,
                parameters=parameters,
                session_id=session_id,
                error=trustledger_response.error or "Failed to process payment"
            )
    
    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail={"status": "error", "error": str(e)}
        )

