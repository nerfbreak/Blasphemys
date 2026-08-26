from typing import Optional
import redis.asyncio as aioredis
from arq.connections import ArqRedis, create_pool, RedisSettings
from app.core.config import settings

_redis_client: Optional[aioredis.Redis] = None
_arq_pool: Optional[ArqRedis] = None


def get_redis_settings() -> RedisSettings:
    """Return Arq RedisSettings instance configured from environment."""
    return RedisSettings(
        host=settings.REDIS_HOST,
        port=settings.REDIS_PORT,
        database=settings.REDIS_DB,
        password=settings.REDIS_PASSWORD,
    )


async def get_redis() -> aioredis.Redis:
    """Get or initialize raw async Redis client for general caching/pubsub."""
    global _redis_client
    if _redis_client is None:
        _redis_client = aioredis.from_url(
            settings.REDIS_URL,
            encoding="utf-8",
            decode_responses=True,
        )
    return _redis_client


async def get_arq_pool() -> ArqRedis:
    """Get or initialize ARQ Redis connection pool for job enqueuing."""
    global _arq_pool
    if _arq_pool is None:
        _arq_pool = await create_pool(get_redis_settings())
    return _arq_pool


async def close_redis() -> None:
    """Close Redis clients on shutdown."""
    global _redis_client, _arq_pool
    if _redis_client is not None:
        await _redis_client.close()
        _redis_client = None
    if _arq_pool is not None:
        await _arq_pool.close()
        _arq_pool = None
