from typing import Optional, Dict, Any
from uuid import UUID
from datetime import datetime
from pydantic import BaseModel, Field
from app.models.domain import DomainBaseModel


class ParserOverride(BaseModel):
    sku_col: Optional[int] = Field(default=20, description="0-indexed column for SKU")
    qty_col: Optional[int] = Field(
        default=71, description="0-indexed column for Quantity"
    )
    qty_header_name: Optional[str] = Field(
        default="StokAkhir", description="Preferred header name for quantity"
    )
    warehouse_col: Optional[int] = Field(
        default=None, description="0-indexed column for Warehouse code"
    )
    active_col: Optional[int] = Field(
        default=None, description="0-indexed column for Active status"
    )
    sheet_name: Optional[str] = Field(
        default=None, description="Sheet name if specific"
    )
    header_row: Optional[int] = Field(default=0, description="0-indexed header row")


class DistributorBase(DomainBaseModel):
    name: str = Field(..., min_length=2, max_length=255)
    code: str = Field(..., min_length=2, max_length=64)
    username: str = Field(..., min_length=1, max_length=128)
    warehouse: str = Field(..., min_length=1, max_length=64)
    is_active: bool = True
    parser_override: Optional[Dict[str, Any]] = None
    stock_import_mapping: Optional[Dict[str, Any]] = Field(
        default=None,
        description="Optional JSONB stock import mapping configuration",
    )


class DistributorCreate(DistributorBase):
    password: str = Field(
        ..., min_length=1, description="Plaintext password to encrypt at rest"
    )


class DistributorUpdate(DomainBaseModel):
    name: Optional[str] = Field(default=None, min_length=2, max_length=255)
    code: Optional[str] = Field(default=None, min_length=2, max_length=64)
    username: Optional[str] = Field(default=None, min_length=1, max_length=128)
    warehouse: Optional[str] = Field(default=None, min_length=1, max_length=64)
    is_active: Optional[bool] = None
    password: Optional[str] = Field(default=None, min_length=1)
    parser_override: Optional[Dict[str, Any]] = None
    stock_import_mapping: Optional[Dict[str, Any]] = None


class DistributorResponse(DistributorBase):
    id: UUID
    created_at: datetime
    updated_at: Optional[datetime] = None


class DistributorSKUMultiplierBase(DomainBaseModel):
    sku: str = Field(..., min_length=1, max_length=64)
    multiplier: float = Field(..., gt=0)


class DistributorSKUMultiplierCreate(DistributorSKUMultiplierBase):
    distributor_id: UUID


class DistributorSKUMultiplierResponse(DistributorSKUMultiplierBase):
    id: UUID
    distributor_id: UUID
    created_at: datetime
    updated_at: Optional[datetime] = None
