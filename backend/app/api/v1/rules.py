from typing import List
from uuid import UUID, uuid4
from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException, status

from app.models.domain import UserRole
from app.schemas.settings import (
    SKULocalRuleBase,
    SKULocalRuleCreate,
    SKULocalRuleResponse,
)
from app.schemas.distributor import (
    DistributorSKUMultiplierCreate,
    DistributorSKUMultiplierResponse,
)
from app.services.sku_service import SKUService, SKURule
from app.services.distributor_service import DistributorService
from app.api.deps import (
    get_sku_service,
    get_distributor_service,
    require_role,
    get_current_user,
    TokenPayload,
)

router = APIRouter(prefix="/rules", tags=["rules"])


@router.get("/leading-zeros", response_model=List[SKULocalRuleResponse])
async def list_leading_zero_rules(
    sku_svc: SKUService = Depends(get_sku_service),
    current_user: TokenPayload = Depends(get_current_user),
):
    now = datetime.now(timezone.utc)
    return [
        SKULocalRuleResponse(
            id=r.id or uuid4(),
            prefix=r.prefix,
            target_length=r.target_length,
            is_active=r.is_active,
            created_at=now,
        )
        for r in sku_svc.rules
    ]


@router.post(
    "/leading-zeros",
    response_model=SKULocalRuleResponse,
    status_code=status.HTTP_201_CREATED,
)
async def create_leading_zero_rule(
    rule_in: SKULocalRuleCreate,
    sku_svc: SKUService = Depends(get_sku_service),
    current_user: TokenPayload = Depends(require_role(UserRole.SUPERUSER)),
):
    rule_id = uuid4()
    now = datetime.now(timezone.utc)
    new_rule = SKURule(
        id=rule_id,
        prefix=rule_in.prefix,
        target_length=rule_in.target_length,
        is_active=rule_in.is_active,
    )
    sku_svc.rules.append(new_rule)
    return SKULocalRuleResponse(
        id=rule_id,
        prefix=new_rule.prefix,
        target_length=new_rule.target_length,
        is_active=new_rule.is_active,
        created_at=now,
    )


@router.post(
    "/multipliers",
    response_model=DistributorSKUMultiplierResponse,
    status_code=status.HTTP_201_CREATED,
)
async def create_multiplier_rule(
    multiplier_in: DistributorSKUMultiplierCreate,
    dist_svc: DistributorService = Depends(get_distributor_service),
    current_user: TokenPayload = Depends(require_role(UserRole.SUPERUSER)),
):
    return dist_svc.add_in_memory_multiplier(multiplier_in)
