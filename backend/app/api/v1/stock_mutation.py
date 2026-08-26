from typing import Optional
from uuid import UUID
from datetime import date
from pydantic import BaseModel
from fastapi import APIRouter, Depends, HTTPException, status

from app.models.domain import WorkflowType
from app.schemas.runs import RunResponse
from app.services.run_service import RunService, DistributorBusyError
from app.api.deps import get_run_service, get_current_user, TokenPayload

router = APIRouter(prefix="/workflows/stock-mutation", tags=["stock-mutation"])


class StockMutationRequest(BaseModel):
    distributor_id: UUID
    start_date: Optional[date] = None
    end_date: Optional[date] = None


@router.post(
    "/execute", response_model=RunResponse, status_code=status.HTTP_202_ACCEPTED
)
async def execute_stock_mutation(
    req: StockMutationRequest,
    run_svc: RunService = Depends(get_run_service),
    current_user: TokenPayload = Depends(get_current_user),
):
    try:
        user_uuid = UUID(current_user.sub) if len(current_user.sub) == 36 else None
        run = run_svc.create_in_memory_run(
            distributor_id=req.distributor_id,
            workflow_type=WorkflowType.STOCK_MUTATION.value,
            requested_by=user_uuid,
            config_snapshot={
                "start_date": str(req.start_date) if req.start_date else None,
                "end_date": str(req.end_date) if req.end_date else None,
            },
        )
        return run
    except DistributorBusyError as e:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail={
                "error": {
                    "code": "DISTRIBUTOR_BUSY",
                    "category": "distributor",
                    "message": "Distributor has an active run currently in progress.",
                    "details": {
                        "distributor_id": str(e.distributor_id),
                        "active_run_id": str(e.active_run_id)
                        if e.active_run_id
                        else None,
                    },
                }
            },
        )
