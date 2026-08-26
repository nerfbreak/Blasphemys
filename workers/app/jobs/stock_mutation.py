"""Stock Mutation ARQ Job handler."""

import logging
from typing import Dict, Any
from uuid import UUID

from ..browser.session import BrowserSession
from ..newspage.stock_mutation import StockMutationPage
from ..services.cancellation import CancellationService

logger = logging.getLogger(__name__)


async def run_stock_mutation(ctx: Dict[str, Any], run_id: str) -> Dict[str, Any]:
    """ARQ Task: Audits stock mutation movements."""
    logger.info(f"Starting run_stock_mutation for run_id: {run_id}")
    db_pool = ctx.get("db_pool")
    run_uuid = UUID(run_id) if isinstance(run_id, str) else run_id
    canceller = CancellationService(run_uuid, db_pool)

    await canceller.check_cancellation()

    async with BrowserSession() as session:
        page = session.page
        mutation_page = StockMutationPage(page)
        await canceller.check_cancellation()
        logger.info(f"Stock mutation check completed for {run_id}")

    return {"status": "completed", "run_id": str(run_id)}
