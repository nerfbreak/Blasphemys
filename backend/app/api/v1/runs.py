from typing import List, Optional
from uuid import UUID
from fastapi import APIRouter, Depends, HTTPException, Query, status

from app.models.domain import RunStatus, WorkflowType
from app.schemas.runs import (
    RunResponse,
    RunCancellationRequest,
    RunStepResponse,
    RunLogResponse,
)
from app.services.run_service import RunService
from app.api.deps import get_run_service, get_current_user, TokenPayload

router = APIRouter(prefix="/runs", tags=["runs"])


@router.get("", response_model=List[RunResponse])
async def list_runs(
    status: Optional[RunStatus] = Query(default=None),
    distributor_id: Optional[UUID] = Query(default=None),
    workflow_type: Optional[WorkflowType] = Query(default=None),
    run_svc: RunService = Depends(get_run_service),
    current_user: TokenPayload = Depends(get_current_user),
):
    runs = list(run_svc._runs.values())
    if status:
        runs = [r for r in runs if r.status == status]
    if distributor_id:
        runs = [r for r in runs if r.distributor_id == distributor_id]
    if workflow_type:
        runs = [r for r in runs if r.workflow_type == workflow_type]
    return runs


@router.get("/{run_id}", response_model=RunResponse)
async def get_run(
    run_id: UUID,
    run_svc: RunService = Depends(get_run_service),
    current_user: TokenPayload = Depends(get_current_user),
):
    run = run_svc._runs.get(run_id)
    if not run:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={
                "error": {"code": "RUN_NOT_FOUND", "message": f"Run {run_id} not found"}
            },
        )
    return run


@router.post("/{run_id}/cancel", response_model=RunResponse)
async def cancel_run(
    run_id: UUID,
    cancel_req: Optional[RunCancellationRequest] = None,
    run_svc: RunService = Depends(get_run_service),
    current_user: TokenPayload = Depends(get_current_user),
):
    reason = cancel_req.reason if cancel_req and cancel_req.reason else "User requested"
    try:
        return run_svc.cancel_run(run_id, reason=reason)
    except KeyError:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={
                "error": {"code": "RUN_NOT_FOUND", "message": f"Run {run_id} not found"}
            },
        )
