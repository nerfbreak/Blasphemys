"""Screenshot capture and error artifact retention."""

import logging
from typing import Optional

logger = logging.getLogger(__name__)


class ScreenshotHelper:
    """Captures page screenshots for run event logs and audit verification."""

    def __init__(self, page):
        self.page = page

    async def capture_png_bytes(self, full_page: bool = True) -> bytes:
        """Captures in-memory PNG screenshot bytes."""
        if not self.page:
            return b""
        try:
            return await self.page.screenshot(full_page=full_page)
        except Exception as exc:
            logger.warning(f"Failed to capture screenshot: {exc}")
            return b""

    async def save_to_file(self, file_path: str, full_page: bool = True) -> bool:
        """Saves screenshot directly to local path."""
        if not self.page:
            return False
        try:
            await self.page.screenshot(path=file_path, full_page=full_page)
            return True
        except Exception as exc:
            logger.warning(f"Failed to save screenshot to {file_path}: {exc}")
            return False
