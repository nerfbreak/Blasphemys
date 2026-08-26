import os
from typing import List, Optional
from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """NP-Next application settings and environment variables."""

    # Project metadata
    PROJECT_NAME: str = "NP-Next"
    API_V1_STR: str = "/api/v1"
    ENVIRONMENT: str = "development"
    DEBUG: bool = False

    # Security & Keys
    SECRET_KEY: str = Field(
        default="01234567890123456789012345678901",  # 32 chars minimum for AES-256
        description="Master encryption key for distributor credentials (32 bytes or 32 chars)",
    )
    DISTRIBUTOR_SECRET_KEY: Optional[str] = None
    JWT_SECRET_KEY: str = "np-next-super-secret-jwt-key-for-development"
    JWT_ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24  # 24 hours

    # CORS
    BACKEND_CORS_ORIGINS: List[str] = [
        "http://localhost:3000",
        "http://localhost:8000",
        "http://127.0.0.1:3000",
        "http://127.0.0.1:8000",
    ]

    # Database (Supabase PostgreSQL)
    DATABASE_URL: str = Field(
        default="postgresql://postgres:postgres@localhost:54322/postgres",
        description="PostgreSQL async connection string",
    )
    SUPABASE_URL: Optional[str] = None
    SUPABASE_SERVICE_ROLE_KEY: Optional[str] = None
    SUPABASE_ANON_KEY: Optional[str] = None

    # Redis & ARQ Queue Broker
    REDIS_URL: str = "redis://localhost:6379/0"
    REDIS_HOST: str = "localhost"
    REDIS_PORT: int = 6379
    REDIS_DB: int = 0
    REDIS_PASSWORD: Optional[str] = None

    # Timeouts (in seconds)
    DEFAULT_NAVIGATION_TIMEOUT: int = 90
    DEFAULT_ACTION_TIMEOUT: int = 30
    DEFAULT_WORKFLOW_TIMEOUT: int = 1800  # 30 mins
    WORKER_HEARTBEAT_INTERVAL: int = 15
    WORKER_STALE_THRESHOLD: int = 180

    # Newspage Global Target
    NEWSPAGE_LOGIN_URL: str = "https://rb-id.np.accenture.com/RB_ID/Logon.aspx"

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=True,
        extra="ignore",
    )

    def get_distributor_secret_key(self) -> bytes:
        """Return 32-byte key for AES-GCM encryption."""
        key_str = self.DISTRIBUTOR_SECRET_KEY or self.SECRET_KEY
        key_bytes = key_str.encode("utf-8")
        if len(key_bytes) < 32:
            key_bytes = key_bytes.ljust(32, b"0")
        return key_bytes[:32]


settings = Settings()
