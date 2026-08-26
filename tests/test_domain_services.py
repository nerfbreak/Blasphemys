import unittest
import sys
from pathlib import Path
from uuid import uuid4

# Add backend directory to sys.path
backend_path = Path(__file__).parent.parent / "backend"
sys.path.insert(0, str(backend_path))

from app.models.domain import ComparisonStatus, RunStatus
from app.services.sku_service import SKUService, SKURule
from app.services.comparison_service import (
    ComparisonService,
    NormalizedStockRow,
    StockItemInput,
    NewspageItemInput,
    ParserColumnConfig,
)
from app.services.run_service import RunService, DistributorBusyError


class TestSKUService(unittest.TestCase):
    def setUp(self):
        self.rules = [
            SKURule(prefix="135", target_length=7),
            SKURule(prefix="137", target_length=7),
            SKURule(prefix="22", target_length=6),
            SKURule(prefix="373", target_length=7),
        ]
        self.service = SKUService(rules=self.rules)

    def test_leading_zero_normalization(self):
        # 135428 -> 0135428
        self.assertEqual(self.service.normalize_sku("135428"), "0135428")
        # 137118 -> 0137118
        self.assertEqual(self.service.normalize_sku("137118"), "0137118")
        # 22583 -> 022583
        self.assertEqual(self.service.normalize_sku("22583"), "022583")
        # 373112 -> 0373112
        self.assertEqual(self.service.normalize_sku("373112"), "0373112")

    def test_unmatched_sku_unchanged(self):
        self.assertEqual(self.service.normalize_sku("99999"), "99999")
        self.assertEqual(self.service.normalize_sku(" 8888 "), "8888")

    def test_normal_skus_no_exclude_prefix(self):
        # 8021803 and 8021804 are normal standard SKUs
        self.assertEqual(self.service.normalize_sku("8021803"), "8021803")
        self.assertEqual(self.service.normalize_sku("8021804"), "8021804")


class TestComparisonService(unittest.TestCase):
    def setUp(self):
        self.service = ComparisonService()

    def test_variance_formula_and_sign_semantics(self):
        # Selisih = Distributor - Newspage
        # Dist 80, Newspage 100 -> Selisih -20 (Mismatch)
        res1 = self.service.compare_stock(distributor_stock=80.0, newspage_stock=100.0)
        self.assertEqual(res1.selisih, -20.0)
        self.assertEqual(res1.status, ComparisonStatus.MISMATCH)

        # Dist 120, Newspage 100 -> Selisih +20 (Mismatch)
        res2 = self.service.compare_stock(distributor_stock=120.0, newspage_stock=100.0)
        self.assertEqual(res2.selisih, 20.0)
        self.assertEqual(res2.status, ComparisonStatus.MISMATCH)

        # Dist 100, Newspage 100 -> Selisih 0 (Match)
        res3 = self.service.compare_stock(distributor_stock=100.0, newspage_stock=100.0)
        self.assertEqual(res3.selisih, 0.0)
        self.assertEqual(res3.status, ComparisonStatus.MATCH)

    def test_multiplier_application_before_comparison(self):
        # Raw qty = 10, multiplier = 12 -> normalized = 120. Newspage = 100 -> Selisih +20
        res = self.service.reconcile_single(
            sku="SKU100",
            raw_qty=10.0,
            multiplier=12.0,
            newspage_qty=100.0,
        )
        self.assertEqual(res.distributor_stock, 120.0)
        self.assertEqual(res.newspage_stock, 100.0)
        self.assertEqual(res.selisih, 20.0)
        self.assertEqual(res.status, ComparisonStatus.MISMATCH)
        self.assertEqual(res.multiplier_applied, 12.0)

    def test_global_defaults_column_resolution(self):
        # Tier 3: Global defaults -> SKU col 20, Qty header StokAkhir / col 71
        config = self.service.resolve_column_config(
            user_override=None,
            distributor_override=None,
        )
        self.assertEqual(config.sku_col, 20)
        self.assertEqual(config.qty_header_name, "StokAkhir")
        self.assertEqual(config.qty_col, 71)

        # Tier 2: Distributor profile override
        dist_override = {"sku_col": 5, "qty_header_name": "QtyFinal", "qty_col": 10}
        config2 = self.service.resolve_column_config(
            user_override=None,
            distributor_override=dist_override,
        )
        self.assertEqual(config2.sku_col, 5)
        self.assertEqual(config2.qty_header_name, "QtyFinal")
        self.assertEqual(config2.qty_col, 10)

        # Tier 1: User override beats distributor override
        user_override = {"sku_col": 1, "qty_col": 2}
        config3 = self.service.resolve_column_config(
            user_override=user_override,
            distributor_override=dist_override,
        )
        self.assertEqual(config3.sku_col, 1)
        self.assertEqual(config3.qty_col, 2)

    def test_reconciliation_batch_and_aggregation(self):
        dist_rows = [
            StockItemInput(
                raw_sku="135428", raw_qty=5.0, warehouse="G01", is_active=True
            ),
            StockItemInput(
                raw_sku="135428", raw_qty=5.0, warehouse="G01", is_active=True
            ),
            StockItemInput(
                raw_sku="8021803", raw_qty=10.0, warehouse="G01", is_active=True
            ),
        ]
        newspage_items = {
            "0135428": NewspageItemInput(
                sku="0135428", description="Product A", quantity=15.0
            ),
            "8021803": NewspageItemInput(
                sku="8021803", description="Special Item", quantity=10.0
            ),
        }
        sku_service = SKUService(rules=[SKURule(prefix="135", target_length=7)])
        multipliers = {"0135428": 1.0, "8021803": 1.0}

        results = self.service.reconcile_dataset(
            dist_rows=dist_rows,
            newspage_items=newspage_items,
            sku_service=sku_service,
            multipliers=multipliers,
            target_warehouse="G01",
        )

        # 0135428: total dist = 10, np = 15 -> selisih = -5 (MISMATCH)
        row_a = next(r for r in results if r.sku == "0135428")
        self.assertEqual(row_a.distributor_stock, 10.0)
        self.assertEqual(row_a.newspage_stock, 15.0)
        self.assertEqual(row_a.selisih, -5.0)
        self.assertEqual(row_a.status, ComparisonStatus.MISMATCH)

        # 8021803: dist = 10, np = 10 -> selisih = 0 (MATCH)
        row_b = next(r for r in results if r.sku == "8021803")
        self.assertEqual(row_b.distributor_stock, 10.0)
        self.assertEqual(row_b.newspage_stock, 10.0)
        self.assertEqual(row_b.selisih, 0.0)
        self.assertEqual(row_b.status, ComparisonStatus.MATCH)


class TestRunService(unittest.TestCase):
    def setUp(self):
        self.service = RunService()

    def test_distributor_lock_invariant(self):
        dist_a = uuid4()
        dist_b = uuid4()

        # Start active run for dist A
        run_a = self.service.create_in_memory_run(
            distributor_id=dist_a, workflow_type="inventory_adjustment"
        )
        self.assertEqual(run_a.status, RunStatus.QUEUED)

        # Concurrent run for same distributor A must fail with DistributorBusyError
        with self.assertRaises(DistributorBusyError):
            self.service.create_in_memory_run(
                distributor_id=dist_a, workflow_type="inventory_adjustment"
            )

        # Distributor B can run concurrently
        run_b = self.service.create_in_memory_run(
            distributor_id=dist_b, workflow_type="inventory_adjustment"
        )
        self.assertEqual(run_b.status, RunStatus.QUEUED)

        # Complete run A -> Distributor A unlocked
        self.service.update_run_status(run_a.id, RunStatus.COMPLETED)
        run_a_new = self.service.create_in_memory_run(
            distributor_id=dist_a, workflow_type="inventory_adjustment"
        )
        self.assertIsNotNone(run_a_new)


if __name__ == "__main__":
    unittest.main()
