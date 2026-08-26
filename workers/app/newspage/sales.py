"""Newspage Sales Export page object."""

import logging
from typing import Optional

from .pages import BasePage

logger = logging.getLogger(__name__)


class SalesPage(BasePage):
    """Automates extraction of Newspage sales reports (Invoices, Orders, Summaries)."""

    SELECTOR_START_DATE = "input[name$='txtStartDate'], #txtStartDate"
    SELECTOR_END_DATE = "input[name$='txtEndDate'], #txtEndDate"
    SELECTOR_EXPORT_TYPE_SELECT = "select[name$='ddlExportType'], #ddlExportType"
    SELECTOR_GENERATE_BTN = (
        "input[name$='btnGenerate'], #btnGenerate, button[id$='btnGenerate']"
    )
    SELECTOR_DOWNLOAD_LINK = "a[id$='lnkDownload'], a:has-text('Download')"

    async def execute_sales_export(
        self, start_date: str, end_date: str, export_type: str = "INVOICE_DETAIL"
    ) -> bool:
        """Fills date range, selects export type, and triggers sales export."""
        logger.info(
            f"Extracting sales: type={export_type}, range={start_date} to {end_date}"
        )
        await self.wait_and_fill(self.SELECTOR_START_DATE, start_date)
        await self.wait_and_fill(self.SELECTOR_END_DATE, end_date)
        try:
            await self.select_option_by_value_or_text(
                self.SELECTOR_EXPORT_TYPE_SELECT, export_type
            )
        except Exception:
            pass
        await self.wait_and_click(self.SELECTOR_GENERATE_BTN)
        return True
