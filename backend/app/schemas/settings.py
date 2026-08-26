from typing import Optional, List, Dict, Any
from uuid import UUID
from datetime import datetime
from pydantic import BaseModel, Field
from app.models.domain import DomainBaseModel


class SKULocalRuleBase(DomainBaseModel):
    prefix: str = Field(..., min_length=1, max_length=32)
    target_length: int = Field(..., gt=0, le=32)
    is_active: bool = True


class SKULocalRuleCreate(SKULocalRuleBase):
    pass


class SKULocalRuleResponse(SKULocalRuleBase):
    id: UUID
    created_at: datetime


class SystemSettingsBase(DomainBaseModel):
    navigation_timeout_seconds: int = Field(default=90, ge=10, le=600)
    action_timeout_seconds: int = Field(default=30, ge=5, le=300)
    workflow_timeout_seconds: int = Field(default=1800, ge=60, le=7200)
    worker_heartbeat_interval_seconds: int = Field(default=15, ge=5, le=60)
    worker_stale_threshold_seconds: int = Field(default=180, ge=30, le=600)
    global_newspage_login_url: str = Field(
        default="https://rb-id.np.accenture.com/RB_ID/Logon.aspx",
        min_length=10,
    )


class SystemSettingsUpdate(DomainBaseModel):
    navigation_timeout_seconds: Optional[int] = Field(default=None, ge=10, le=600)
    action_timeout_seconds: Optional[int] = Field(default=None, ge=5, le=300)
    workflow_timeout_seconds: Optional[int] = Field(default=None, ge=60, le=7200)
    worker_heartbeat_interval_seconds: Optional[int] = Field(default=None, ge=5, le=60)
    worker_stale_threshold_seconds: Optional[int] = Field(default=None, ge=30, le=600)
    global_newspage_login_url: Optional[str] = Field(default=None, min_length=10)


class SystemSettingsResponse(SystemSettingsBase):
    updated_at: Optional[datetime] = None
