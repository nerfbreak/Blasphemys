"""Browser session management and Playwright lifecycle wrapper."""

from typing import Optional, Dict, Any
from contextlib import asynccontextmanager


class BrowserSession:
    """Manages isolated Chromium browser contexts and pages with guaranteed teardown."""

    def __init__(
        self,
        headless: bool = True,
        viewport: Optional[Dict[str, int]] = None,
        navigation_timeout_ms: int = 60000,
        action_timeout_ms: int = 30000,
    ):
        self.headless = headless
        self.viewport = viewport or {"width": 1280, "height": 800}
        self.navigation_timeout_ms = navigation_timeout_ms
        self.action_timeout_ms = action_timeout_ms

        self.playwright = None
        self.browser = None
        self.context = None
        self.page = None

    async def __aenter__(self):
        try:
            from playwright.async_api import async_playwright

            self.playwright = await async_playwright().start()
            self.browser = await self.playwright.chromium.launch(
                headless=self.headless,
                args=["--no-sandbox", "--disable-dev-shm-usage"],
            )
            self.context = await self.browser.new_context(
                viewport=self.viewport,
                ignore_https_errors=True,
            )
            self.page = await self.context.new_page()
            self.page.set_default_navigation_timeout(self.navigation_timeout_ms)
            self.page.set_default_timeout(self.action_timeout_ms)
            return self
        except Exception:
            await self.close()
            raise

    async def __aexit__(self, exc_type, exc_val, exc_tb):
        await self.close()

    async def close(self):
        """Guarantee teardown of page, context, browser, and playwright instance."""
        if self.page:
            try:
                await self.page.close()
            except Exception:
                pass
            self.page = None

        if self.context:
            try:
                await self.context.close()
            except Exception:
                pass
            self.context = None

        if self.browser:
            try:
                await self.browser.close()
            except Exception:
                pass
            self.browser = None

        if self.playwright:
            try:
                await self.playwright.stop()
            except Exception:
                pass
            self.playwright = None
