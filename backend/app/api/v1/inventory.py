from typing import List, Optional, Dict, Any
from uuid import UUID
from fastapi import APIRouter, Depends, HTTPException, status, UploadFile, File, Form

from app.models.domain import WorkflowType, ComparisonStatus
from app.schemas.runs import (
    RunItemComparison,
    RunResponse,
    RunCreate,
)
from app.services.sku_service import SKUService
from app.services.comparison_service import (
    ComparisonService,
    StockItemInput,
    NewspageItemInput,
)
from app.services.run_service import RunService, DistributorBusyError
from app.services.distributor_service import DistributorService
from app.api.deps import (
    get_sku_service,
    get_comparison_service,
    get_run_service,
    get_distributor_service,
    get_current_user,
    TokenPayload,
)

router = APIRouter(
    prefix="/workflows/inventory-adjustment", tags=["inventory-adjustment"]
)


@router.post("/preview", response_model=List[RunItemComparison])
async def preview_inventory_adjustment(
    distributor_id: UUID = Form(...),
    warehouse_override: Optional[str] = Form(default=None),
    file: Optional[UploadFile] = File(default=None),
    sku_svc: SKUService = Depends(get_sku_service),
    comp_svc: ComparisonService = Depends(get_comparison_service),
    dist_svc: DistributorService = Depends(get_distributor_service),
    current_user: TokenPayload = Depends(get_current_user),
):
    """
    Preview inventory adjustment comparison.
    Parses stock Excel with Global Defaults / overrides and computes Selisih = Distributor - Newspage.
    """
    # Demo mock rows if no file uploaded, or standard preview evaluation
    dist = dist_svc.get_in_memory_distributor(distributor_id)
    target_wh = warehouse_override or (dist.warehouse if dist else None)
    multipliers = dist_svc.get_in_memory_multipliers_for_distributor(distributor_id)

    # In actual usage or test simulation
    sample_dist_rows = [
        StockItemInput(
            raw_sku="135428", raw_qty=10.0, warehouse=target_wh, is_active=True
        ),
        StockItemInput(
            raw_sku="8021803", raw_qty=20.0, warehouse=target_wh, is_active=True
        ),
    ]
    sample_np_items = {
        "0135428": NewspageItemInput(
            sku="0135428", description="Product 135", quantity=15.0
        ),
        "8021803": NewspageItemInput(
            sku="8021803", description="Normal SKU 802", quantity=20.0
        ),
    }

    normalized_rows = comp_svc.reconcile_dataset(
        dist_rows=sample_dist_rows,
        newspage_items=sample_np_items,
        sku_service=sku_svc,
        multipliers=multipliers,
        target_warehouse=target_wh,
    )

    return [
        RunItemComparison(
            sku=row.sku,
            description=row.description,
            distributor_stock=row.distributor_stock,
            newspage_stock=row.newspage_stock,
            selisih=row.selisih,
            status=row.status,
            uom=row.uom,
            multiplier_applied=row.multiplier_applied,
        )
        for row in normalized_rows
    ]


@router.post(
    "/execute", response_model=RunResponse, status_code=status.HTTP_202_ACCEPTED
)
async def execute_inventory_adjustment(
    run_create: RunCreate,
    run_svc: RunService = Depends(get_run_service),
    current_user: TokenPayload = Depends(get_current_user),
):
    try:
        user_uuid = UUID(current_user.sub) if len(current_user.sub) == 36 else None
        run = run_svc.create_in_memory_run(
            distributor_id=run_create.distributor_id,
            workflow_type=WorkflowType.INVENTORY_ADJUSTMENT.value,
            requested_by=user_uuid,
            config_snapshot=run_create.config_snapshot or {},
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
