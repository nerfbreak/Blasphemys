"""Cancellation listener and abort token management."""

import asyncio
import logging
from uuid import UUID

logger = logging.getLogger(__name__)


class CancellationError(Exception):
    """Raised when an automation run is cancelled by Operator or Superuser."""

    pass


class CancellationService:
    """Monitors cancellation status in DB or Redis and raises CancellationError to abort execution."""

    def __init__(self, run_id: UUID, db_pool=None):
        self.run_id = run_id
        self.db_pool = db_pool
        self._cancelled = False

    def mark_cancelled(self):
        """Sets internal cancellation flag."""
        self._cancelled = True

    async def check_cancellation(self):
        """Checks if cancellation has been requested. Raises CancellationError if cancelled."""
        if self._cancelled:
            raise CancellationError(f"Run {self.run_id} was cancelled.")

        if self.db_pool:
            try:
                async with self.db_pool.acquire() as conn:
                    status = await conn.fetchval(
                        "SELECT status FROM automation_runs WHERE id = $1",
                        self.run_id,
                    )
                    if status in ("cancelling", "cancelled"):
                        self._cancelled = True
                        raise CancellationError(
                            f"Run {self.run_id} cancelled via database status: {status}"
                        )
            except CancellationError:
                raise
            except Exception as exc:
                logger.warning(
                    f"Error checking cancellation status for {self.run_id}: {exc}"
                )
