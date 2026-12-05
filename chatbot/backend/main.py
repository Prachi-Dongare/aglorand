"""
Main FastAPI application for AI Agent Backend.
Handles chat messages and TrustLedger integration.
"""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from dotenv import load_dotenv
import os
import sys
import httpx

# Ensure backend root is in sys.path
sys.path.insert(0, os.path.dirname(__file__))

from api.chat import router as chat_router
from config import settings
from services.trustledger import TrustLedgerClient

# Load environment variables
load_dotenv()

# Create FastAPI app
app = FastAPI(
    title="AI Agent Backend",
    description="Backend for secure transaction agent with TrustLedger integration",
    version="2.0.0"
)

# Configure CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5174",
        "http://localhost:3000",
        "http://127.0.0.1:5174",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Initialize TrustLedger client
trustledger = TrustLedgerClient()


async def check_trustledger_health() -> bool:
    """Check if TrustLedger backend is running."""
    res = await trustledger.check_health()
    return res.get("status") in ("ok", "healthy")


# Include routers
app.include_router(chat_router, prefix="/agent", tags=["agent"])


@app.get("/agent/health")
async def health_check():
    """
    Health check endpoint.
    Reports Agent Backend and TrustLedger connection status.
    """
    trustledger_connected = await check_trustledger_health()
    
    return {
        "status": "ok" if trustledger_connected else "degraded",
        "service": "AI Agent Backend",
        "version": "2.0.0",
        "trustledger_connected": trustledger_connected,
        "trustledger_url": trustledger.base_url
    }


@app.get("/")
async def root():
    """Root endpoint."""
    return {
        "message": "AI Agent Backend is running",
        "docs": "/docs"
    }


if __name__ == "__main__":
    import uvicorn
    
    port = int(os.getenv("PORT", 4022))
    uvicorn.run(
        "main:app",
        host="0.0.0.0",
        port=port,
        reload=False
    )
