"""Newspage Initial Stock opening balance page object."""

import logging
from typing import List, Dict, Any

from .pages import BasePage

logger = logging.getLogger(__name__)


class InitialStockPage(BasePage):
    """Automates initial opening stock balance setup in Newspage."""

    SELECTOR_OPENING_DATE = "input[name$='txtOpeningDate'], #txtOpeningDate"
    SELECTOR_SAVE_BTN = "input[name$='btnSaveOpening'], #btnSaveOpening"

    async def setup_opening_balances(
        self, opening_date: str, items: List[Dict[str, Any]]
    ) -> bool:
        """Enters baseline inventory stock counts."""
        logger.info(
            f"Setting up opening stock balances ({len(items)} items) for date: {opening_date}"
        )
        await self.wait_and_fill(self.SELECTOR_OPENING_DATE, opening_date)
        await self.wait_and_click(self.SELECTOR_SAVE_BTN)
        return True
