from typing import Optional, List, Dict, Any
from uuid import UUID
from datetime import datetime
from pydantic import BaseModel, Field
from app.models.domain import (
    WorkflowType,
    RunStatus,
    StepStatus,
    ComparisonStatus,
    DomainBaseModel,
)


class RunStepBase(DomainBaseModel):
    step_name: str = Field(..., min_length=1, max_length=128)
    status: StepStatus = StepStatus.PENDING
    details: Optional[Dict[str, Any]] = None


class RunStepResponse(RunStepBase):
    id: UUID
    run_id: UUID
    started_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None


class RunLogBase(DomainBaseModel):
    level: str = Field(default="INFO", max_length=16)
    message: str
    context: Optional[Dict[str, Any]] = None


class RunLogResponse(RunLogBase):
    id: int
    run_id: UUID
    created_at: datetime


class RunArtifactResponse(DomainBaseModel):
    id: UUID
    run_id: UUID
    artifact_type: str
    storage_path: str
    file_size: Optional[int] = None
    created_at: datetime


class RunItemComparison(DomainBaseModel):
    sku: str
    description: Optional[str] = None
    distributor_stock: float
    newspage_stock: float
    selisih: float
    status: ComparisonStatus
    uom: Optional[str] = None
    multiplier_applied: float = 1.0


class RunBase(DomainBaseModel):
    workflow_type: WorkflowType
    distributor_id: UUID
    config_snapshot: Optional[Dict[str, Any]] = None


class RunCreate(RunBase):
    requested_by: Optional[UUID] = None
    file_id: Optional[str] = None
    preview_items: Optional[List[RunItemComparison]] = None


class RunResponse(RunBase):
    id: UUID
    requested_by: Optional[UUID] = None
    worker_id: Optional[UUID] = None
    status: RunStatus
    progress_percentage: int = 0
    current_step: Optional[str] = None
    error_details: Optional[Dict[str, Any]] = None
    created_at: datetime
    started_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None
    steps: Optional[List[RunStepResponse]] = None


class RunCancellationRequest(BaseModel):
    reason: Optional[str] = Field(default="User requested cancellation")
