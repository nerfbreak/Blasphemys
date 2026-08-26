"""Newspage authentication and session handling."""

import logging
from typing import Optional

logger = logging.getLogger(__name__)


class NewspageLoginHelper:
    """Handles Newspage DMS login interactions and session interceptor dialogs."""

    # Selectors for standard Newspage ASP.NET logon form
    SELECTOR_USER_ID = "input[name$='txtUserid'], #txtUserid, input[id$='txtUserid']"
    SELECTOR_PASSWORD = "input[name$='txtPasswd'], #txtPasswd, input[id$='txtPasswd']"
    SELECTOR_LOGIN_BTN = "input[name$='btnLogin'], #btnLogin, input[id$='btnLogin'], button[id$='btnLogin']"

    # Interceptor / Concurrent session prompt selector
    SELECTOR_CONTINUE_BTN = "input[name$='SYS_ASCX_btnContinue'], #SYS_ASCX_btnContinue, input[id$='btnContinue']"

    def __init__(self, page):
        self.page = page

    async def login(self, login_url: str, username: str, password: str) -> bool:
        """
        Navigates to login URL, fills credentials, clicks login,
        and intercepts multi-session 'btnContinue' prompts if present.
        """
        logger.info(f"Navigating to login page: {login_url}")
        await self.page.goto(login_url, wait_until="domcontentloaded")

        # Fill credentials
        await self.page.wait_for_selector(self.SELECTOR_USER_ID, state="visible")
        await self.page.fill(self.SELECTOR_USER_ID, username)
        await self.page.fill(self.SELECTOR_PASSWORD, password)

        # Click submit
        await self.page.click(self.SELECTOR_LOGIN_BTN)

        # Handle potential session interceptor / concurrent login dialog
        try:
            continue_btn = await self.page.wait_for_selector(
                self.SELECTOR_CONTINUE_BTN,
                state="visible",
                timeout=5000,
            )
            if continue_btn:
                logger.info(
                    "Session conflict detected. Clicking SYS_ASCX_btnContinue to force session takeover."
                )
                await continue_btn.click()
                await self.page.wait_for_load_state("domcontentloaded")
        except Exception:
            # No interceptor appeared, continue normally
            pass

        # Verify login success by checking that login input is gone or main container is present
        try:
            await self.page.wait_for_selector(
                self.SELECTOR_USER_ID, state="hidden", timeout=15000
            )
            return True
        except Exception as exc:
            logger.error(f"Login verification failed: {exc}")
            return False
