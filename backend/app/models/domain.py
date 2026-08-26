from enum import Enum
from typing import Optional, Dict, Any
from pydantic import BaseModel, ConfigDict


class UserRole(str, Enum):
    SUPERUSER = "SUPERUSER"
    OPERATOR = "OPERATOR"


class RunStatus(str, Enum):
    QUEUED = "queued"
    RUNNING = "running"
    CANCELLING = "cancelling"
    COMPLETED = "completed"
    FAILED = "failed"
    CANCELLED = "cancelled"


class StepStatus(str, Enum):
    PENDING = "pending"
    RUNNING = "running"
    COMPLETED = "completed"
    FAILED = "failed"
    SKIPPED = "skipped"


class WorkerStatus(str, Enum):
    STARTING = "starting"
    STANDBY = "standby"
    BUSY = "busy"
    STOPPING = "stopping"
    OFFLINE = "offline"
    ERROR = "error"


class WorkflowType(str, Enum):
    INVENTORY_ADJUSTMENT = "inventory_adjustment"
    SALES_EXTRACTION = "sales_extraction"
    PROMOTION_COMPARISON = "promotion_comparison"
    STOCK_MUTATION = "stock_mutation"
    CLEARANCE_STOCK = "clearance_stock"
    INITIAL_STOCK = "initial_stock"


class ComparisonStatus(str, Enum):
    MATCH = "Match"
    MISMATCH = "Mismatch"


class DomainBaseModel(BaseModel):
    model_config = ConfigDict(from_attributes=True, populate_by_name=True)
