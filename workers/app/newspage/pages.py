"""Base Page Object and common Newspage DOM wrappers."""

import logging
from typing import Optional, List, Dict, Any

logger = logging.getLogger(__name__)


class BasePage:
    """Base class for all Newspage Page Objects. Isolates DOM selectors and browser actions."""

    def __init__(self, page):
        self.page = page

    async def wait_and_click(self, selector: str, timeout_ms: int = 15000):
        """Wait for element to be visible and click."""
        await self.page.wait_for_selector(selector, state="visible", timeout=timeout_ms)
        await self.page.click(selector)

    async def wait_and_fill(self, selector: str, value: str, timeout_ms: int = 15000):
        """Wait for text input to be visible and fill value."""
        await self.page.wait_for_selector(selector, state="visible", timeout=timeout_ms)
        await self.page.fill(selector, value)

    async def select_option_by_value_or_text(
        self, selector: str, value_or_text: str, timeout_ms: int = 15000
    ):
        """Select dropdown option by value or label."""
        await self.page.wait_for_selector(selector, state="visible", timeout=timeout_ms)
        try:
            await self.page.select_option(selector, value=value_or_text)
        except Exception:
            await self.page.select_option(selector, label=value_or_text)

    async def get_table_data(
        self, row_selector: str, col_selector: str = "td"
    ) -> List[List[str]]:
        """Extracts text content matrix from a rendered table or grid."""
        rows = await self.page.query_selector_all(row_selector)
        table_data = []
        for row in rows:
            cols = await row.query_selector_all(col_selector)
            row_vals = []
            for col in cols:
                txt = (await col.inner_text()).strip()
                row_vals.append(txt)
            if row_vals:
                table_data.append(row_vals)
        return table_data
