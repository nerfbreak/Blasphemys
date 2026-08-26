from typing import List
from uuid import UUID, uuid4
from datetime import datetime, timezone
from fastapi import APIRouter, Depends

from app.models.domain import UserRole, WorkerStatus
from app.schemas.worker import WorkerHeartbeatResponse, WorkerHeartbeatCreate
from app.api.deps import require_role, TokenPayload

router = APIRouter(prefix="/workers", tags=["workers"])

# Demo active workers
_mock_workers = [
    WorkerHeartbeatResponse(
        worker_id=uuid4(),
        hostname="worker-prod-01",
        status=WorkerStatus.STANDBY,
        current_job_id=None,
        last_heartbeat_at=datetime.now(timezone.utc),
        is_healthy=True,
    ),
    WorkerHeartbeatResponse(
        worker_id=uuid4(),
        hostname="worker-prod-02",
        status=WorkerStatus.BUSY,
        current_job_id=uuid4(),
        last_heartbeat_at=datetime.now(timezone.utc),
        is_healthy=True,
    ),
]


@router.get("", response_model=List[WorkerHeartbeatResponse])
async def list_workers(
    current_user: TokenPayload = Depends(require_role(UserRole.SUPERUSER)),
):
    return _mock_workers
