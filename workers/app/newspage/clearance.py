"""Newspage Clearance Stock categorisation page object."""

import logging
from typing import List, Dict, Any

from .pages import BasePage

logger = logging.getLogger(__name__)


class ClearanceStockPage(BasePage):
    """Automates moving stock to clearance or near-expiry bins."""

    SELECTOR_CLEARANCE_BIN_SELECT = "select[name$='ddlTargetBin'], #ddlTargetBin"
    SELECTOR_APPLY_BTN = "input[name$='btnApplyClearance'], #btnApplyClearance"

    async def execute_clearance_transfer(
        self, target_bin: str, items: List[Dict[str, Any]]
    ) -> bool:
        """Executes clearance inventory transfer in Newspage."""
        logger.info(f"Transferring {len(items)} items to clearance bin: {target_bin}")
        try:
            await self.select_option_by_value_or_text(
                self.SELECTOR_CLEARANCE_BIN_SELECT, target_bin
            )
        except Exception:
            pass
        await self.wait_and_click(self.SELECTOR_APPLY_BTN)
        return True
