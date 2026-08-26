from typing import Optional, Generator, AsyncGenerator
from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from jose import JWTError
from uuid import UUID
import asyncpg

from app.core.config import settings
from app.core.security import verify_access_token
from app.core.database import get_db_connection
from app.models.domain import UserRole
from app.schemas.auth import TokenPayload, UserResponse
from app.services.sku_service import SKUService, SKURule
from app.services.comparison_service import ComparisonService
from app.services.run_service import RunService
from app.services.distributor_service import DistributorService

oauth2_scheme = OAuth2PasswordBearer(
    tokenUrl=f"{settings.API_V1_STR}/auth/login", auto_error=False
)

# Shared singleton services for in-memory / testing states
_sku_service = SKUService(
    rules=[
        SKURule(prefix="135", target_length=7),
        SKURule(prefix="137", target_length=7),
        SKURule(prefix="22", target_length=6),
        SKURule(prefix="373", target_length=7),
    ]
)
_comparison_service = ComparisonService()
_run_service = RunService()
_distributor_service = DistributorService()


def get_sku_service() -> SKUService:
    return _sku_service


def get_comparison_service() -> ComparisonService:
    return _comparison_service


def get_run_service() -> RunService:
    return _run_service


def get_distributor_service() -> DistributorService:
    return _distributor_service


async def get_current_user(
    token: Optional[str] = Depends(oauth2_scheme),
) -> TokenPayload:
    """
    Validate JWT bearer token from Supabase / NP-Next auth.
    """
    if not token:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail={
                "error": {
                    "code": "NOT_AUTHENTICATED",
                    "message": "Authentication token missing",
                }
            },
            headers={"WWW-Authenticate": "Bearer"},
        )
    payload = verify_access_token(token)
    if not payload:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail={
                "error": {
                    "code": "INVALID_TOKEN",
                    "message": "Could not validate credentials",
                }
            },
            headers={"WWW-Authenticate": "Bearer"},
        )
    user_id = str(payload.get("sub", ""))
    role_str = payload.get("role") or (payload.get("app_metadata", {}).get("role"))
    role = UserRole(role_str) if role_str else UserRole.OPERATOR
    email = payload.get("email")
    return TokenPayload(sub=user_id, role=role, email=email)


def require_role(required_role: UserRole):
    """
    Dependency enforcing minimum RBAC role hierarchy.
    SUPERUSER can access all routes. OPERATOR can only access non-SUPERUSER routes.
    """

    def role_checker(
        current_user: TokenPayload = Depends(get_current_user),
    ) -> TokenPayload:
        if (
            required_role == UserRole.SUPERUSER
            and current_user.role != UserRole.SUPERUSER
        ):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail={
                    "error": {
                        "code": "UNAUTHORIZED_ROLE",
                        "category": "authorization",
                        "message": "Superuser role required for this resource",
                    }
                },
            )
        return current_user

    return role_checker
