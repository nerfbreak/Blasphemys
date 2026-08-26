"""Browser and worker cleanup utilities."""

import logging
from typing import Optional

logger = logging.getLogger(__name__)


async def safe_cleanup_browser(
    page=None,
    context=None,
    browser=None,
    playwright=None,
):
    """Guaranteed safe teardown of all browser automation resources."""
    if page:
        try:
            await page.close()
        except Exception as e:
            logger.debug(f"Error closing page: {e}")

    if context:
        try:
            await context.close()
        except Exception as e:
            logger.debug(f"Error closing context: {e}")

    if browser:
        try:
            await browser.close()
        except Exception as e:
            logger.debug(f"Error closing browser: {e}")

    if playwright:
        try:
            await playwright.stop()
        except Exception as e:
            logger.debug(f"Error stopping playwright: {e}")
