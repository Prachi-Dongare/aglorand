"""FastAPI routes for TrustLedger blockchain operations."""

from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, status

from app.models.audit_models import (
    AuditRequest,
    AuditResponse,
    PaymentRequest,
    PaymentResponse,
    VerificationResponse,
    WalletResponse,
)
from app.services.blockchain_service import BlockchainService

router = APIRouter()


def get_blockchain_service() -> BlockchainService:
    """Create a blockchain service dependency."""
    return BlockchainService()


@router.get("/health", tags=["health"])
async def health_check() -> dict[str, str]:
    """Return the health status of the service."""
    return {"status": "healthy", "network": "Algorand Testnet"}


@router.get("/wallet/balance", response_model=WalletResponse, tags=["wallet"])
async def get_wallet_balance(
    service: BlockchainService = Depends(get_blockchain_service),
) -> WalletResponse:
    """Get the configured wallet balance."""
    try:
        result = service.get_wallet_balance()
        if not result.get("success", False):
            raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=result.get("error", "Wallet balance lookup failed"))

        return WalletResponse(
            address=result.get("address", ""),
            balance_microalgos=int(result.get("balance_microalgos", 0)),
            balance_algo=float(result.get("balance_algos", 0.0)),
        )
    except HTTPException:
        raise
    except Exception:
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail="Wallet balance lookup failed")


@router.post("/payment", response_model=PaymentResponse, tags=["payment"])
async def send_payment(
    payload: PaymentRequest,
    service: BlockchainService = Depends(get_blockchain_service),
) -> PaymentResponse:
    """Send a payment transaction."""
    try:
        result = service.send_payment(
            receiver=payload.receiver,
            amount_microalgos=payload.amount_microalgos,
            note=payload.note.encode("utf-8") if payload.note else None,
        )
        if not result.get("success", False):
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=result.get("error", "Payment failed"))

        return PaymentResponse(
            success=True,
            txid=result.get("txid", ""),
            confirmed_round=int(result.get("confirmed_round", 0) or 0),
            sender=result.get("sender", ""),
            receiver=payload.receiver,
            amount=int(result.get("amount", 0)),
            fee=int(result.get("fee", 0)),
        )
    except HTTPException:
        raise
    except Exception:
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail="Payment transaction failed") from None


@router.post("/audit", response_model=AuditResponse, tags=["audit"])
async def store_audit_record(
    payload: AuditRequest,
    service: BlockchainService = Depends(get_blockchain_service),
) -> AuditResponse:
    """Store an audit record as an on-chain transaction note."""
    try:
        result = service.store_audit_record(
            request_id=payload.request_id,
            response_hash=payload.response_hash,
            payment_txid=payload.payment_txid,
            decision=payload.decision,
            risk_score=payload.risk_score,
            reason=payload.reason,
        )
        if not result.get("success", False):
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=result.get("error", "Audit storage failed"))

        return AuditResponse(
            success=True,
            audit_txid=result.get("audit_txid", ""),
            confirmed_round=int(result.get("confirmed_round", 0) or 0),
        )
    except HTTPException:
        raise
    except Exception:
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail="Audit storage failed") from None


@router.get("/verify/{txid}", response_model=VerificationResponse, tags=["verification"])
async def verify_transaction(
    txid: str,
    service: BlockchainService = Depends(get_blockchain_service),
) -> VerificationResponse:
    """Verify a transaction and return its decoded audit payload."""
    try:
        result = service.verify_transaction(txid)
        if not result.get("verified", False):
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=result.get("error", "Transaction not found"))

        return VerificationResponse(
            verified=True,
            confirmed_round=result.get("confirmed_round"),
            audit_record=result.get("audit_record"),
            error=None,
        )
    except HTTPException:
        raise
    except Exception:
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail="Transaction verification failed") from None
