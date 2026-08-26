from typing import List, Dict, Optional, Any
from pydantic import BaseModel, Field
from app.models.domain import ComparisonStatus, DomainBaseModel
from app.services.sku_service import SKUService


class ParserColumnConfig(BaseModel):
    sku_col: int = Field(
        default=20, description="0-indexed column index for SKU (Global default: 20)"
    )
    qty_col: int = Field(
        default=71,
        description="0-indexed column fallback index for Quantity (Global default: 71)",
    )
    qty_header_name: str = Field(
        default="StokAkhir", description="Preferred header name for quantity"
    )
    warehouse_col: Optional[int] = None
    active_col: Optional[int] = None
    header_row: int = 0
    sheet_name: Optional[str] = None


class NormalizedStockRow(DomainBaseModel):
    sku: str
    description: Optional[str] = None
    distributor_stock: float
    newspage_stock: float
    selisih: float
    status: ComparisonStatus
    uom: Optional[str] = None
    multiplier_applied: float = 1.0


class StockItemInput(BaseModel):
    raw_sku: str
    raw_qty: float
    warehouse: Optional[str] = None
    is_active: bool = True
    uom: Optional[str] = None
    description: Optional[str] = None


class NewspageItemInput(BaseModel):
    sku: str
    description: Optional[str] = None
    description_fallback: Optional[str] = None
    quantity: float


class ComparisonService:
    """
    Core stock reconciliation and variance comparison engine.
    Applies multipliers before aggregation and calculates Selisih = Distributor - Newspage.
    """

    @staticmethod
    def resolve_column_config(
        user_override: Optional[Dict[str, Any]] = None,
        distributor_override: Optional[Dict[str, Any]] = None,
    ) -> ParserColumnConfig:
        """
        Resolve 3-tier hierarchy:
        1. User override
        2. Distributor profile override
        3. Global defaults (SKU: 20, Qty Header: 'StokAkhir', Qty Col: 71)
        """
        config = ParserColumnConfig()

        if distributor_override:
            for k, v in distributor_override.items():
                if v is not None and hasattr(config, k):
                    setattr(config, k, v)

        if user_override:
            for k, v in user_override.items():
                if v is not None and hasattr(config, k):
                    setattr(config, k, v)

        return config

    @staticmethod
    def compare_stock(
        distributor_stock: float,
        newspage_stock: float,
        sku: str = "",
        description: Optional[str] = None,
        uom: Optional[str] = None,
        multiplier_applied: float = 1.0,
    ) -> NormalizedStockRow:
        """
        Locked formula: Selisih = Distributor - Newspage
        Status: Match if Selisih == 0, Mismatch otherwise.
        """
        selisih = round(distributor_stock - newspage_stock, 4)
        status = ComparisonStatus.MATCH if selisih == 0.0 else ComparisonStatus.MISMATCH

        return NormalizedStockRow(
            sku=sku,
            description=description,
            distributor_stock=distributor_stock,
            newspage_stock=newspage_stock,
            selisih=selisih,
            status=status,
            uom=uom,
            multiplier_applied=multiplier_applied,
        )

    def reconcile_single(
        self,
        sku: str,
        raw_qty: float,
        multiplier: float,
        newspage_qty: float,
        description: Optional[str] = None,
        uom: Optional[str] = None,
    ) -> NormalizedStockRow:
        """
        Reconcile single item by applying multiplier BEFORE comparison.
        Normalized Distributor Qty = Raw File Qty * Multiplier
        """
        distributor_qty = raw_qty * multiplier
        return self.compare_stock(
            distributor_stock=distributor_qty,
            newspage_stock=newspage_qty,
            sku=sku,
            description=description,
            uom=uom,
            multiplier_applied=multiplier,
        )

    def reconcile_dataset(
        self,
        dist_rows: List[StockItemInput],
        newspage_items: Dict[str, NewspageItemInput],
        sku_service: SKUService,
        multipliers: Optional[Dict[str, float]] = None,
        target_warehouse: Optional[str] = None,
    ) -> List[NormalizedStockRow]:
        """
        Process and reconcile dataset:
        1. Filter by warehouse and active status
        2. Normalize SKU
        3. Apply multiplier and aggregate distributor totals
        4. Reconcile against Newspage items
        """
        multipliers = multipliers or {}
        distributor_aggregates: Dict[str, float] = {}
        distributor_metadata: Dict[str, Dict[str, Any]] = {}

        for row in dist_rows:
            # Active filter
            if not row.is_active:
                continue

            # Warehouse filter (blank matches all if target_warehouse unset)
            if target_warehouse and row.warehouse:
                if row.warehouse.strip().upper() != target_warehouse.strip().upper():
                    continue

            # Normalize SKU
            norm_sku = sku_service.normalize_sku(row.raw_sku)
            if not norm_sku:
                continue

            # Multiplier applied before aggregation
            mult = multipliers.get(norm_sku, 1.0)
            norm_qty = row.raw_qty * mult

            distributor_aggregates[norm_sku] = (
                distributor_aggregates.get(norm_sku, 0.0) + norm_qty
            )
            if norm_sku not in distributor_metadata:
                distributor_metadata[norm_sku] = {
                    "description": row.description,
                    "uom": row.uom,
                    "multiplier": mult,
                }

        # Combine all unique SKUs from distributor and Newspage
        all_skus = set(distributor_aggregates.keys()).union(newspage_items.keys())
        results: List[NormalizedStockRow] = []

        for sku in sorted(all_skus):
            dist_stock = distributor_aggregates.get(sku, 0.0)
            np_item = newspage_items.get(sku)
            np_stock = np_item.quantity if np_item else 0.0

            desc = None
            if np_item:
                desc = np_item.description or np_item.description_fallback
            if not desc and sku in distributor_metadata:
                desc = distributor_metadata[sku].get("description")

            uom = distributor_metadata.get(sku, {}).get("uom")
            mult = distributor_metadata.get(sku, {}).get(
                "multiplier", multipliers.get(sku, 1.0)
            )

            row_res = self.compare_stock(
                distributor_stock=dist_stock,
                newspage_stock=np_stock,
                sku=sku,
                description=desc,
                uom=uom,
                multiplier_applied=mult,
            )
            results.append(row_res)

        return results
