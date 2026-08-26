import unittest
import asyncio
from unittest.mock import AsyncMock, MagicMock
from uuid import uuid4, UUID
import sys
from pathlib import Path

# Add workers and backend paths
root_path = Path(__file__).parent.parent
sys.path.insert(0, str(root_path))
sys.path.insert(0, str(root_path / "workers"))
sys.path.insert(0, str(root_path / "backend"))

from workers.app.browser.login import NewspageLoginHelper
from workers.app.browser.navigation import NavigationHelper
from workers.app.browser.waits import WaitUtils
from workers.app.browser.screenshots import ScreenshotHelper
from workers.app.browser.cleanup import safe_cleanup_browser
from workers.app.newspage.pages import BasePage
from workers.app.newspage.inventory_master import InventoryMasterPage
from workers.app.newspage.sales import SalesPage
from workers.app.newspage.promotion import PromotionPage
from workers.app.newspage.inventory_adjustment import InventoryAdjustmentPage
from workers.app.newspage.stock_mutation import StockMutationPage
from workers.app.newspage.clearance import ClearanceStockPage
from workers.app.newspage.initial_stock import InitialStockPage
from workers.app.services.heartbeat import (
    HeartbeatService,
    HEARTBEAT_INTERVAL_SECONDS,
    STALE_WORKER_THRESHOLD_SECONDS,
)
from workers.app.services.cancellation import CancellationService, CancellationError
from workers.app.worker import WorkerSettings, startup, shutdown
from workers.app.jobs.inventory_adjustment import run_inventory_adjustment
from workers.app.jobs.sales_extraction import run_sales_extraction
from workers.app.jobs.promotion_sync import run_promotion_sync
from workers.app.jobs.stock_mutation import run_stock_mutation
from workers.app.jobs.clearance_stock import run_clearance_stock
from workers.app.jobs.initial_stock import run_initial_stock


class TestWorkerEngine(unittest.IsolatedAsyncioTestCase):
    async def test_heartbeat_service_lifecycle(self):
        worker_id = uuid4()
        service = HeartbeatService(worker_id=worker_id)
        self.assertEqual(service._status, "standby")
        service.set_status("busy")
        self.assertEqual(service._status, "busy")

        # Test start and stop
        service.start()
        self.assertTrue(service._running)
        await service.stop()
        self.assertFalse(service._running)

    async def test_stale_worker_threshold_constants(self):
        self.assertEqual(HEARTBEAT_INTERVAL_SECONDS, 15)
        self.assertEqual(STALE_WORKER_THRESHOLD_SECONDS, 180)

    async def test_cancellation_service_trigger(self):
        run_id = uuid4()
        canceller = CancellationService(run_id=run_id)

        # Initially not cancelled
        await canceller.check_cancellation()

        # Mark cancelled
        canceller.mark_cancelled()
        with self.assertRaises(CancellationError):
            await canceller.check_cancellation()

    async def test_worker_settings_and_all_six_jobs(self):
        self.assertEqual(len(WorkerSettings.functions), 6)
        expected_funcs = [
            run_inventory_adjustment,
            run_sales_extraction,
            run_promotion_sync,
            run_stock_mutation,
            run_clearance_stock,
            run_initial_stock,
        ]
        self.assertEqual(WorkerSettings.functions, expected_funcs)
        self.assertEqual(WorkerSettings.job_timeout, 3600)
        self.assertEqual(WorkerSettings.max_jobs, 10)

    async def test_worker_startup_and_shutdown_hooks(self):
        ctx = {}
        await startup(ctx)
        self.assertIn("worker_id", ctx)
        self.assertIn("heartbeat_service", ctx)
        self.assertTrue(ctx["heartbeat_service"]._running)

        await shutdown(ctx)
        self.assertFalse(ctx["heartbeat_service"]._running)

    async def test_newspage_login_helper_with_interceptor(self):
        mock_page = AsyncMock()
        mock_continue_btn = AsyncMock()

        mock_page.goto = AsyncMock()
        mock_page.fill = AsyncMock()
        mock_page.click = AsyncMock()
        mock_page.wait_for_selector = AsyncMock(
            side_effect=[
                None,  # user id
                mock_continue_btn,  # continue btn interceptor
                None,  # wait for hidden
            ]
        )
        mock_page.wait_for_load_state = AsyncMock()

        login_helper = NewspageLoginHelper(mock_page)
        res = await login_helper.login(
            "https://rb-id.np.accenture.com/RB_ID/Logon.aspx", "testuser", "secretpass"
        )
        self.assertTrue(res)
        mock_continue_btn.click.assert_awaited_once()

    async def test_inventory_master_page_export_contract(self):
        mock_page = AsyncMock()
        mock_page.wait_for_selector = AsyncMock()
        mock_page.click = AsyncMock()
        mock_page.fill = AsyncMock()
        mock_page.select_option = AsyncMock()

        page_obj = InventoryMasterPage(mock_page)
        success = await page_obj.execute_inventory_master_export(warehouse_code="WH01")
        self.assertTrue(success)

        # Verify interface id and dynamic warehouse input calls
        mock_page.fill.assert_any_await(
            page_obj.SELECTOR_INTERFACE_SEARCH_INPUT, "E_20150315090000028"
        )
        mock_page.fill.assert_any_await(page_obj.SELECTOR_WAREHOUSE_INPUT, "WH01")

    async def test_inventory_adjustment_page_batch_posting(self):
        mock_page = AsyncMock()
        mock_page.wait_for_selector = AsyncMock()
        mock_page.click = AsyncMock()
        mock_page.fill = AsyncMock()
        mock_page.select_option = AsyncMock()

        page_obj = InventoryAdjustmentPage(mock_page)
        items = [
            {"sku": "0135428", "selisih": -10},
            {"sku": "0137118", "selisih": 5},
        ]
        success = await page_obj.submit_adjustment_batch(
            items, reason_code="STOCK_OPNAME"
        )
        self.assertTrue(success)
        mock_page.fill.assert_any_await(page_obj.SELECTOR_SKU_INPUT, "0135428")
        mock_page.fill.assert_any_await(page_obj.SELECTOR_QTY_INPUT, "-10")
        mock_page.fill.assert_any_await(page_obj.SELECTOR_SKU_INPUT, "0137118")
        mock_page.fill.assert_any_await(page_obj.SELECTOR_QTY_INPUT, "5")

    async def test_safe_cleanup_browser(self):
        mock_page = AsyncMock()
        mock_context = AsyncMock()
        mock_browser = AsyncMock()
        mock_pw = AsyncMock()

        await safe_cleanup_browser(mock_page, mock_context, mock_browser, mock_pw)
        mock_page.close.assert_awaited_once()
        mock_context.close.assert_awaited_once()
        mock_browser.close.assert_awaited_once()
        mock_pw.stop.assert_awaited_once()

    async def test_wait_utils_condition(self):
        counter = 0

        def check():
            nonlocal counter
            counter += 1
            return counter >= 2

        res = await WaitUtils.wait_for_condition(check, timeout=2.0, interval=0.01)
        self.assertTrue(res)

    async def test_job_execution_with_cancelled_state(self):
        run_id = str(uuid4())
        canceller = CancellationService(UUID(run_id))
        canceller.mark_cancelled()

        # Should immediately raise CancellationError on check
        with self.assertRaises(CancellationError):
            await canceller.check_cancellation()


if __name__ == "__main__":
    unittest.main()
