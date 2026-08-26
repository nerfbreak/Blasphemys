from fastapi import APIRouter, Depends, HTTPException, status
from uuid import UUID, uuid4
from datetime import datetime, timezone

from app.schemas.auth import LoginRequest, TokenResponse, UserResponse
from app.models.domain import UserRole
from app.core.security import create_access_token
from app.api.deps import get_current_user, TokenPayload

router = APIRouter(prefix="/auth", tags=["auth"])

# Demo in-memory superuser
MOCK_USER_ID = UUID("00000000-0000-0000-0000-000000000001")


@router.post("/login", response_model=TokenResponse)
async def login(req: LoginRequest):
    # Dummy authentication logic for development/testing
    role = (
        UserRole.SUPERUSER
        if "superuser" in req.email.lower() or "admin" in req.email.lower()
        else UserRole.OPERATOR
    )
    token = create_access_token(subject=str(MOCK_USER_ID), role=role, email=req.email)
    user = UserResponse(
        id=MOCK_USER_ID,
        email=req.email,
        full_name="NP Operator",
        role=role,
        is_active=True,
        created_at=datetime.now(timezone.utc),
    )
    return TokenResponse(access_token=token, token_type="bearer", user=user)


@router.get("/me", response_model=UserResponse)
async def get_me(current_user: TokenPayload = Depends(get_current_user)):
    return UserResponse(
        id=UUID(current_user.sub) if len(current_user.sub) == 36 else MOCK_USER_ID,
        email=current_user.email or "operator@npnext.local",
        full_name="Authenticated User",
        role=current_user.role,
        is_active=True,
        created_at=datetime.now(timezone.utc),
    )
