"""Newspage Stock Mutation audit and entry page object."""

import logging

from .pages import BasePage

logger = logging.getLogger(__name__)


class StockMutationPage(BasePage):
    """Handles verification and extraction of stock mutation logs."""

    SELECTOR_WAREHOUSE_INPUT = "input[name$='txtWarehouseCode'], #txtWarehouseCode"
    SELECTOR_SEARCH_BTN = (
        "input[name$='btnSearch'], #btnSearch, button[id$='btnSearch']"
    )
    SELECTOR_GRID_ROWS = "table[id$='grdMutation'] tr.grid-row"

    async def fetch_mutation_history(self, warehouse_code: str):
        """Filters mutation log for specific warehouse."""
        logger.info(f"Fetching stock mutation logs for warehouse: {warehouse_code}")
        await self.wait_and_fill(self.SELECTOR_WAREHOUSE_INPUT, warehouse_code)
        await self.wait_and_click(self.SELECTOR_SEARCH_BTN)
        return await self.get_table_data(self.SELECTOR_GRID_ROWS)
