from typing import List, Optional
from uuid import UUID
from fastapi import APIRouter, Depends, HTTPException, Query, status

from app.models.domain import UserRole
from app.schemas.distributor import (
    DistributorCreate,
    DistributorUpdate,
    DistributorResponse,
)
from app.services.distributor_service import DistributorService
from app.api.deps import (
    get_distributor_service,
    require_role,
    get_current_user,
    TokenPayload,
)

router = APIRouter(prefix="/distributors", tags=["distributors"])


@router.get("", response_model=List[DistributorResponse])
async def list_distributors(
    search: Optional[str] = Query(default=None),
    is_active: Optional[bool] = Query(default=None),
    service: DistributorService = Depends(get_distributor_service),
    current_user: TokenPayload = Depends(get_current_user),
):
    return service.list_in_memory_distributors(search=search, is_active=is_active)


@router.post(
    "", response_model=DistributorResponse, status_code=status.HTTP_201_CREATED
)
async def create_distributor(
    dist_in: DistributorCreate,
    service: DistributorService = Depends(get_distributor_service),
    current_user: TokenPayload = Depends(require_role(UserRole.SUPERUSER)),
):
    return service.create_in_memory_distributor(dist_in)


@router.get("/{distributor_id}", response_model=DistributorResponse)
async def get_distributor(
    distributor_id: UUID,
    service: DistributorService = Depends(get_distributor_service),
    current_user: TokenPayload = Depends(get_current_user),
):
    dist = service.get_in_memory_distributor(distributor_id)
    if not dist:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={
                "error": {
                    "code": "DISTRIBUTOR_NOT_FOUND",
                    "message": "Distributor not found",
                }
            },
        )
    return dist
