from typing import Optional, Dict, Any
from uuid import UUID
from datetime import datetime
from pydantic import BaseModel, Field
from app.models.domain import WorkerStatus, DomainBaseModel


class WorkerHeartbeatBase(DomainBaseModel):
    hostname: str
    status: WorkerStatus = WorkerStatus.STANDBY
    current_job_id: Optional[UUID] = None
    metadata: Optional[Dict[str, Any]] = None


class WorkerHeartbeatCreate(WorkerHeartbeatBase):
    worker_id: UUID


class WorkerHeartbeatResponse(WorkerHeartbeatBase):
    worker_id: UUID
    last_heartbeat_at: datetime
    is_healthy: bool = True
