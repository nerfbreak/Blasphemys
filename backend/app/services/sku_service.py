from typing import List, Optional
from pydantic import BaseModel, Field
from uuid import UUID


class SKURule(BaseModel):
    id: Optional[UUID] = None
    prefix: str = Field(..., min_length=1, max_length=32)
    target_length: int = Field(..., gt=0, le=32)
    is_active: bool = True


class SKUService:
    """
    Data-driven SKU normalization engine.
    Applies leading zero rules based on matching prefix patterns.
    """

    def __init__(self, rules: Optional[List[SKURule]] = None):
        self.rules = rules or []

    def normalize_sku(self, raw_sku: str) -> str:
        """
        Normalize a raw SKU string by trimming whitespace and applying leading zero padding rules.
        Prefix match -> pad with '0' to target_length if current length < target_length.
        If no rule matches, return trimmed string.
        """
        if not raw_sku:
            return ""

        sku = str(raw_sku).strip()

        # Find first matching active rule
        for rule in self.rules:
            if not rule.is_active:
                continue

            if sku.startswith(rule.prefix):
                if len(sku) < rule.target_length:
                    sku = sku.zfill(rule.target_length)
                break

        return sku
