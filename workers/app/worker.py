"""ARQ Worker entrypoint, worker settings, and lifecycle hooks."""

import asyncio
import logging
from typing import Dict, Any
from uuid import uuid4

from arq.connections import RedisSettings

from .jobs.inventory_adjustment import run_inventory_adjustment
from .jobs.sales_extraction import run_sales_extraction
from .jobs.promotion_sync import run_promotion_sync
from .jobs.stock_mutation import run_stock_mutation
from .jobs.clearance_stock import run_clearance_stock
from .jobs.initial_stock import run_initial_stock
from .services.heartbeat import HeartbeatService

logger = logging.getLogger(__name__)


async def startup(ctx: Dict[str, Any]):
    """ARQ startup hook: initializes worker ID and starts 15-second heartbeat loop."""
    worker_id = uuid4()
    ctx["worker_id"] = worker_id
    logger.info(f"Worker starting up with ID: {worker_id}")

    heartbeat_svc = HeartbeatService(worker_id=worker_id, db_pool=ctx.get("db_pool"))
    heartbeat_svc.start()
    ctx["heartbeat_service"] = heartbeat_svc


async def shutdown(ctx: Dict[str, Any]):
    """ARQ shutdown hook: stops heartbeat loop and flushes connections."""
    logger.info(f"Worker shutting down: {ctx.get('worker_id')}")
    heartbeat_svc = ctx.get("heartbeat_service")
    if heartbeat_svc:
        await heartbeat_svc.stop()


class WorkerSettings:
    """ARQ Worker configuration and job registry."""

    functions = [
        run_inventory_adjustment,
        run_sales_extraction,
        run_promotion_sync,
        run_stock_mutation,
        run_clearance_stock,
        run_initial_stock,
    ]
    on_startup = startup
    on_shutdown = shutdown
    redis_settings = RedisSettings(host="localhost", port=6379)
    max_jobs = 10
    job_timeout = 3600  # 1 hour max
    keep_result = 300
