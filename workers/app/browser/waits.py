"""Dynamic wait utilities and condition polling."""

import asyncio
import time
from typing import Callable, Any, Optional


class WaitUtils:
    """Provides resilient condition polling and ASP.NET postback synchronization."""

    @staticmethod
    async def wait_for_condition(
        condition: Callable[[], Any],
        timeout: float = 30.0,
        interval: float = 0.5,
        error_message: str = "Condition timed out",
    ) -> Any:
        """Polls async or sync condition callable until truthy or timeout."""
        start_time = time.time()
        while time.time() - start_time < timeout:
            res = condition()
            if asyncio.iscoroutine(res):
                res = await res
            if res:
                return res
            await asyncio.sleep(interval)
        raise TimeoutError(f"{error_message} after {timeout} seconds")

    @staticmethod
    async def wait_for_postback_complete(page, timeout_ms: int = 15000):
        """Waits for ASP.NET WebForms __doPostBack or update panel AJAX activity to settle."""
        try:
            await page.wait_for_load_state("networkidle", timeout=timeout_ms)
        except Exception:
            # Fallback to domcontentloaded if networkidle doesn't settle
            await page.wait_for_load_state("domcontentloaded", timeout=timeout_ms)
