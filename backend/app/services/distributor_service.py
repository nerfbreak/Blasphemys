from typing import List, Optional, Dict, Any
from uuid import UUID, uuid4
from datetime import datetime, timezone
import asyncpg

from app.schemas.distributor import (
    DistributorCreate,
    DistributorUpdate,
    DistributorResponse,
    DistributorSKUMultiplierCreate,
    DistributorSKUMultiplierResponse,
)
from app.core.security import encrypt_distributor_password, decrypt_distributor_password


class DistributorService:
    """
    Distributor domain management service.
    Handles credential encryption/decryption, parser overrides, and multiplier bindings.
    """

    def __init__(self):
        # In-memory dictionary for testing/caching
        self._distributors: Dict[UUID, Dict[str, Any]] = {}
        self._multipliers: Dict[UUID, Dict[str, Any]] = {}

    def create_in_memory_distributor(
        self, data: DistributorCreate
    ) -> DistributorResponse:
        dist_id = uuid4()
        encrypted_pw = encrypt_distributor_password(data.password)
        now = datetime.now(timezone.utc)
        record = {
            "id": dist_id,
            "name": data.name,
            "code": data.code,
            "username": data.username,
            "warehouse": data.warehouse,
            "encrypted_password": encrypted_pw,
            "is_active": data.is_active,
            "parser_override": data.parser_override,
            "stock_import_mapping": data.stock_import_mapping,
            "created_at": now,
            "updated_at": now,
        }
        self._distributors[dist_id] = record
        return DistributorResponse(**record)

    def get_in_memory_distributor(
        self, distributor_id: UUID
    ) -> Optional[DistributorResponse]:
        record = self._distributors.get(distributor_id)
        if not record:
            return None
        return DistributorResponse(**record)

    def get_decrypted_password(self, distributor_id: UUID) -> Optional[str]:
        record = self._distributors.get(distributor_id)
        if not record:
            return None
        return decrypt_distributor_password(record["encrypted_password"])

    def list_in_memory_distributors(
        self,
        search: Optional[str] = None,
        is_active: Optional[bool] = None,
    ) -> List[DistributorResponse]:
        results = []
        for record in self._distributors.values():
            if is_active is not None and record["is_active"] != is_active:
                continue
            if search:
                query = search.lower()
                if (
                    query not in record["name"].lower()
                    and query not in record["code"].lower()
                ):
                    continue
            results.append(DistributorResponse(**record))
        return results

    def add_in_memory_multiplier(
        self, data: DistributorSKUMultiplierCreate
    ) -> DistributorSKUMultiplierResponse:
        mult_id = uuid4()
        now = datetime.now(timezone.utc)
        record = {
            "id": mult_id,
            "distributor_id": data.distributor_id,
            "sku": data.sku,
            "multiplier": data.multiplier,
            "created_at": now,
            "updated_at": now,
        }
        self._multipliers[mult_id] = record
        return DistributorSKUMultiplierResponse(**record)

    def get_in_memory_multipliers_for_distributor(
        self, distributor_id: UUID
    ) -> Dict[str, float]:
        res = {}
        for rec in self._multipliers.values():
            if rec["distributor_id"] == distributor_id:
                res[rec["sku"]] = rec["multiplier"]
        return res
