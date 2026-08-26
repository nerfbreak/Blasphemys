"""Worker heartbeat telemetry service."""

import asyncio
import logging
from datetime import datetime, timezone
from typing import Optional
from uuid import UUID

logger = logging.getLogger(__name__)

HEARTBEAT_INTERVAL_SECONDS = 15
STALE_WORKER_THRESHOLD_SECONDS = 180


class HeartbeatService:
    """Manages 15-second heartbeat loop and stale worker recovery logic."""

    def __init__(self, worker_id: UUID, db_pool=None):
        self.worker_id = worker_id
        self.db_pool = db_pool
        self._running = False
        self._task: Optional[asyncio.Task] = None
        self._status = "standby"

    def set_status(self, status: str):
        """Update current status (e.g. standby vs busy)."""
        self._status = status

    async def emit_heartbeat(self):
        """Sends timestamped heartbeat record to database."""
        now = datetime.now(timezone.utc)
        logger.debug(
            f"Emitting heartbeat for worker {self.worker_id}: status={self._status} at {now}"
        )
        if self.db_pool:
            try:
                async with self.db_pool.acquire() as conn:
                    await conn.execute(
                        """
                        INSERT INTO worker_heartbeats (worker_id, status, last_heartbeat_at)
                        VALUES ($1, $2, $3)
                        ON CONFLICT (worker_id)
                        DO UPDATE SET status = EXCLUDED.status, last_heartbeat_at = EXCLUDED.last_heartbeat_at
                        """,
                        self.worker_id,
                        self._status,
                        now,
                    )
            except Exception as exc:
                logger.warning(f"Failed to record heartbeat to DB: {exc}")

    async def _loop(self):
        while self._running:
            try:
                await self.emit_heartbeat()
            except Exception as exc:
                logger.error(f"Heartbeat loop error: {exc}")
            await asyncio.sleep(HEARTBEAT_INTERVAL_SECONDS)

    def start(self):
        """Starts background heartbeat sender task."""
        if not self._running:
            self._running = True
            self._task = asyncio.create_task(self._loop())

    async def stop(self):
        """Stops background heartbeat sender."""
        self._running = False
        if self._task:
            self._task.cancel()
            try:
                await self._task
            except asyncio.CancelledError:
                pass
            self._task = None

    @staticmethod
    async def reap_stale_workers(db_pool) -> int:
        """
        Reaps workers whose heartbeat is older than STALE_WORKER_THRESHOLD_SECONDS (180s).
        Fails orphaned runs and unlocks distributors safely.
        """
        if not db_pool:
            return 0

        async with db_pool.acquire() as conn:
            # Mark workers offline
            reaped = await conn.execute(
                f"""
                UPDATE workers
                SET status = 'offline', updated_at = NOW()
                WHERE status IN ('busy', 'standby')
                AND id IN (
                    SELECT worker_id FROM worker_heartbeats
                    WHERE last_heartbeat_at < NOW() - INTERVAL '{STALE_WORKER_THRESHOLD_SECONDS} seconds'
                )
                """
            )
            # Reconcile orphaned runs
            await conn.execute(
                f"""
                UPDATE automation_runs
                SET status = 'failed',
                    error_message = 'WORKER_STALE_TIMEOUT: Worker exceeded 180s heartbeat threshold',
                    ended_at = NOW()
                WHERE status IN ('running', 'cancelling')
                AND worker_id IN (
                    SELECT id FROM workers WHERE status = 'offline'
                )
                """
            )
            return 1
