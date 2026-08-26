from typing import List
from uuid import UUID
from fastapi import APIRouter, Depends, status

from app.models.domain import UserRole
from app.schemas.settings import (
    SystemSettingsBase,
    SystemSettingsUpdate,
    SystemSettingsResponse,
)
from app.core.config import settings
from app.api.deps import require_role, get_current_user, TokenPayload

router = APIRouter(prefix="/settings", tags=["settings"])

_current_settings = SystemSettingsResponse(
    navigation_timeout_seconds=settings.DEFAULT_NAVIGATION_TIMEOUT,
    action_timeout_seconds=settings.DEFAULT_ACTION_TIMEOUT,
    workflow_timeout_seconds=settings.DEFAULT_WORKFLOW_TIMEOUT,
    worker_heartbeat_interval_seconds=settings.WORKER_HEARTBEAT_INTERVAL,
    worker_stale_threshold_seconds=settings.WORKER_STALE_THRESHOLD,
    global_newspage_login_url=settings.NEWSPAGE_LOGIN_URL,
)


@router.get("", response_model=SystemSettingsResponse)
async def get_system_settings(current_user: TokenPayload = Depends(get_current_user)):
    return _current_settings


@router.put("", response_model=SystemSettingsResponse)
async def update_system_settings(
    settings_in: SystemSettingsUpdate,
    current_user: TokenPayload = Depends(require_role(UserRole.SUPERUSER)),
):
    update_data = settings_in.model_dump(exclude_unset=True)
    for k, v in update_data.items():
        if hasattr(_current_settings, k):
            setattr(_current_settings, k, v)
    return _current_settings
