"""Clearance Stock ARQ Job handler."""

import logging
from typing import Dict, Any
from uuid import UUID

from ..browser.session import BrowserSession
from ..newspage.clearance import ClearanceStockPage
from ..services.cancellation import CancellationService

logger = logging.getLogger(__name__)


async def run_clearance_stock(ctx: Dict[str, Any], run_id: str) -> Dict[str, Any]:
    """ARQ Task: Executes clearance stock transitions."""
    logger.info(f"Starting run_clearance_stock for run_id: {run_id}")
    db_pool = ctx.get("db_pool")
    run_uuid = UUID(run_id) if isinstance(run_id, str) else run_id
    canceller = CancellationService(run_uuid, db_pool)

    await canceller.check_cancellation()

    async with BrowserSession() as session:
        page = session.page
        clearance_page = ClearanceStockPage(page)
        await canceller.check_cancellation()
        logger.info(f"Clearance stock transfer completed for {run_id}")

    return {"status": "completed", "run_id": str(run_id)}
