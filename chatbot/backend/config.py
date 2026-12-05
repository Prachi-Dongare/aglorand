"""
Configuration settings for the AI Agent Backend.
"""

import os
from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    """Application settings."""
    
    # API Configuration
    PORT: int = int(os.getenv("PORT", 4022))
    HOST: str = os.getenv("HOST", "0.0.0.0")
    DEBUG: bool = os.getenv("DEBUG", "True").lower() == "true"
    
    # CORS Configuration
    CORS_ORIGINS: list = [
        "http://localhost:5174",
        "http://localhost:3000",
        "http://127.0.0.1:5174",
    ]
    
    # Frontend URL
    FRONTEND_URL: str = "http://localhost:5174"
    
    # Service Configuration
    SERVICE_NAME: str = "AI Agent Backend"
    SERVICE_VERSION: str = "1.0.0"
    
    class Config:
        env_file = ".env"
        case_sensitive = True
        extra = "ignore"


settings = Settings()
