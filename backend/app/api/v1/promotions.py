from typing import Optional
from uuid import UUID
from pydantic import BaseModel
from fastapi import APIRouter, Depends, HTTPException, status

from app.models.domain import WorkflowType
from app.schemas.runs import RunResponse
from app.services.run_service import RunService, DistributorBusyError
from app.api.deps import get_run_service, get_current_user, TokenPayload

router = APIRouter(
    prefix="/workflows/promotion-comparison", tags=["promotion-comparison"]
)


class PromotionComparisonRequest(BaseModel):
    distributor_id: UUID
    claim_id: Optional[str] = None
    promo_period: Optional[str] = None


@router.post(
    "/execute", response_model=RunResponse, status_code=status.HTTP_202_ACCEPTED
)
async def execute_promotion_comparison(
    req: PromotionComparisonRequest,
    run_svc: RunService = Depends(get_run_service),
    current_user: TokenPayload = Depends(get_current_user),
):
    try:
        user_uuid = UUID(current_user.sub) if len(current_user.sub) == 36 else None
        run = run_svc.create_in_memory_run(
            distributor_id=req.distributor_id,
            workflow_type=WorkflowType.PROMOTION_COMPARISON.value,
            requested_by=user_uuid,
            config_snapshot={
                "claim_id": req.claim_id,
                "promo_period": req.promo_period,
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
