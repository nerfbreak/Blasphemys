"""Newspage Inventory Master export page object and automated workflow."""

import logging
from typing import Optional, List, Dict, Any

from .pages import BasePage

logger = logging.getLogger(__name__)


class InventoryMasterPage(BasePage):
    """
    Automates extraction of INVT_MASTER via System -> Import/Export Job in Newspage DMS.
    Flow:
      1. Menu: System -> Import/Export Job
      2. Click 'Add Job'
      3. Select Job Type 'E' (Export)
      4. Select 'Text Inventory Master'
      5. Click Next
      6. Search Interface ID 'E_20150315090000028'
      7. Select File Type 'D'
      8. Set Standard separator
      9. Apply dynamic Warehouse filter
      10. Click Add
      11. Click Save
      12. Wait for Job output / download
    """

    # Selectors
    INTERFACE_ID = "E_20150315090000028"
    JOB_TYPE_EXPORT = "E"
    FILE_TYPE_DELIMITED = "D"

    SELECTOR_ADD_JOB_BTN = "input[name$='btnAddJob'], #btnAddJob, button[id$='btnAddJob'], a:has-text('Add Job')"
    SELECTOR_JOB_TYPE_SELECT = "select[name$='ddlJobType'], #ddlJobType"
    SELECTOR_JOB_TEMPLATE_SELECT = "select[name$='ddlTemplate'], #ddlTemplate"
    SELECTOR_NEXT_BTN = "input[name$='btnNext'], #btnNext, button[id$='btnNext']"
    SELECTOR_INTERFACE_SEARCH_INPUT = "input[name$='txtInterfaceId'], #txtInterfaceId"
    SELECTOR_FILE_TYPE_SELECT = "select[name$='ddlFileType'], #ddlFileType"
    SELECTOR_SEPARATOR_SELECT = "select[name$='ddlSeparator'], #ddlSeparator"
    SELECTOR_WAREHOUSE_INPUT = (
        "input[name$='txtWarehouse'], #txtWarehouse, input[name$='txtLocation']"
    )
    SELECTOR_ADD_FILTER_BTN = (
        "input[name$='btnAddFilter'], #btnAddFilter, button[id$='btnAddFilter']"
    )
    SELECTOR_SAVE_BTN = "input[name$='btnSave'], #btnSave, button[id$='btnSave']"
    SELECTOR_STATUS_TABLE = "table[id$='grdJobList'], table.grid-view"

    async def execute_inventory_master_export(self, warehouse_code: str) -> bool:
        """Executes full sequence to trigger and export Text Inventory Master."""
        logger.info(
            f"Triggering Text Inventory Master export for warehouse: {warehouse_code}"
        )

        # 1. Click Add Job
        await self.wait_and_click(self.SELECTOR_ADD_JOB_BTN)

        # 2. Select Job Type E (Export)
        await self.select_option_by_value_or_text(
            self.SELECTOR_JOB_TYPE_SELECT, self.JOB_TYPE_EXPORT
        )

        # 3. Select 'Text Inventory Master' template
        await self.select_option_by_value_or_text(
            self.SELECTOR_JOB_TEMPLATE_SELECT, "Text Inventory Master"
        )

        # 4. Click Next
        await self.wait_and_click(self.SELECTOR_NEXT_BTN)

        # 5. Interface ID search E_20150315090000028
        await self.wait_and_fill(
            self.SELECTOR_INTERFACE_SEARCH_INPUT, self.INTERFACE_ID
        )

        # 6. Select File Type D (Delimited)
        await self.select_option_by_value_or_text(
            self.SELECTOR_FILE_TYPE_SELECT, self.FILE_TYPE_DELIMITED
        )

        # 7. Set separator
        try:
            await self.select_option_by_value_or_text(
                self.SELECTOR_SEPARATOR_SELECT, "Standard"
            )
        except Exception:
            pass

        # 8. Apply dynamic warehouse filter
        if warehouse_code:
            await self.wait_and_fill(self.SELECTOR_WAREHOUSE_INPUT, warehouse_code)
            try:
                await self.wait_and_click(self.SELECTOR_ADD_FILTER_BTN, timeout_ms=5000)
            except Exception:
                pass

        # 9. Save Job
        await self.wait_and_click(self.SELECTOR_SAVE_BTN)
        logger.info("Text Inventory Master job submitted successfully.")
        return True
