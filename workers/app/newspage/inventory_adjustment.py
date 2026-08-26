"""Newspage Inventory Adjustment execution page object."""

import logging
from typing import List, Dict, Any

from .pages import BasePage

logger = logging.getLogger(__name__)


class InventoryAdjustmentPage(BasePage):
    """
    Automates inputting adjustment lines into Newspage Inventory Adjustment module.
    Preserves Selisih sign conventions (+ / -) and handles batch grid posting.
    """

    SELECTOR_DOC_DATE = "input[name$='txtDocDate'], #txtDocDate"
    SELECTOR_REASON_CODE = "select[name$='ddlReasonCode'], #ddlReasonCode"
    SELECTOR_ADD_ROW_BTN = (
        "input[name$='btnAddRow'], #btnAddRow, button[id$='btnAddRow']"
    )
    SELECTOR_SKU_INPUT = "input[name$='txtProductCode'], #txtProductCode"
    SELECTOR_QTY_INPUT = "input[name$='txtAdjustQty'], #txtAdjustQty"
    SELECTOR_SUBMIT_BTN = (
        "input[name$='btnSubmit'], #btnSubmit, button[id$='btnSubmit']"
    )
    SELECTOR_CONFIRM_DIALOG_OK = (
        "input[name$='btnDialogOK'], #btnDialogOK, button:has-text('OK')"
    )

    async def submit_adjustment_batch(
        self, items: List[Dict[str, Any]], reason_code: str = "STOCK_OPNAME"
    ) -> bool:
        """Enters adjustment items into grid and submits document."""
        logger.info(f"Submitting {len(items)} adjustment items to Newspage")

        # Set reason code
        try:
            await self.select_option_by_value_or_text(
                self.SELECTOR_REASON_CODE, reason_code
            )
        except Exception:
            pass

        # Populate rows
        for item in items:
            sku = str(item.get("sku", ""))
            selisih = str(item.get("selisih", "0"))

            await self.wait_and_click(self.SELECTOR_ADD_ROW_BTN)
            await self.wait_and_fill(self.SELECTOR_SKU_INPUT, sku)
            await self.wait_and_fill(self.SELECTOR_QTY_INPUT, selisih)

        # Submit and confirm
        await self.wait_and_click(self.SELECTOR_SUBMIT_BTN)
        try:
            await self.wait_and_click(self.SELECTOR_CONFIRM_DIALOG_OK, timeout_ms=5000)
        except Exception:
            pass

        return True
