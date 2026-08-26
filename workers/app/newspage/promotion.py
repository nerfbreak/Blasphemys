"""Newspage Promotion management page object."""

import logging

from .pages import BasePage

logger = logging.getLogger(__name__)


class PromotionPage(BasePage):
    """Automates extraction of Newspage promotion discount ledgers."""

    SELECTOR_PERIOD_INPUT = "input[name$='txtPeriod'], #txtPeriod"
    SELECTOR_EXPORT_BTN = (
        "input[name$='btnExportPromo'], #btnExportPromo, button[id$='btnExportPromo']"
    )

    async def export_promotion_ledger(self, period: str) -> bool:
        """Fills promotion period and downloads promotion matrix."""
        logger.info(f"Exporting promotion matrix for period: {period}")
        await self.wait_and_fill(self.SELECTOR_PERIOD_INPUT, period)
        await self.wait_and_click(self.SELECTOR_EXPORT_BTN)
        return True
