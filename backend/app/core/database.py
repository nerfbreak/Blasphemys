from typing import Optional, AsyncGenerator
import asyncpg
from app.core.config import settings

_pool: Optional[asyncpg.Pool] = None


async def get_db_pool() -> asyncpg.Pool:
    """Get or initialize global asyncpg PostgreSQL connection pool."""
    global _pool
    if _pool is None:
        _pool = await asyncpg.create_pool(
            dsn=settings.DATABASE_URL,
            min_size=2,
            max_size=10,
            command_timeout=60,
        )
    return _pool


async def close_db_pool() -> None:
    """Close asyncpg connection pool during application shutdown."""
    global _pool
    if _pool is not None:
        await _pool.close()
        _pool = None


async def get_db_connection() -> AsyncGenerator[asyncpg.Connection, None]:
    """Dependency yielding a database connection from the pool."""
    pool = await get_db_pool()
    async with pool.acquire() as connection:
        yield connection
