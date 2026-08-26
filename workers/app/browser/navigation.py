"""Browser navigation utilities and menu traversals."""

import logging

logger = logging.getLogger(__name__)


class NavigationHelper:
    """Helper for navigating Newspage menu items, iframes, and sub-views."""

    def __init__(self, page):
        self.page = page

    async def navigate_to_menu(self, *menu_path: str):
        """
        Traverses nested menu items in Newspage navigation bar.
        Example: navigate_to_menu("System", "Import/Export Job")
        """
        for item in menu_path:
            logger.info(f"Navigating menu item: {item}")
            # Locate menu link or span by exact text or partial text
            selector = f"text='{item}', a:has-text('{item}'), span:has-text('{item}')"
            await self.page.wait_for_selector(selector, state="visible")
            await self.page.click(selector)
            await self.page.wait_for_load_state("domcontentloaded")

    async def switch_to_content_frame(self, frame_name_or_id: str = "fraContent"):
        """Returns frame or page context for Newspage legacy frameset layout."""
        frame = self.page.frame(name=frame_name_or_id)
        if not frame:
            # Fallback to locator matching id or name
            frame_element = await self.page.query_selector(
                f"iframe#{frame_name_or_id}, iframe[name='{frame_name_or_id}']"
            )
            if frame_element:
                frame = await frame_element.content_frame()
        return frame or self.page
