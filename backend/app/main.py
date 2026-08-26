from fastapi import FastAPI, Request, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from contextlib import asynccontextmanager

from app.core.config import settings
from app.api.v1.auth import router as auth_router
from app.api.v1.distributors import router as distributors_router
from app.api.v1.settings import router as settings_router
from app.api.v1.rules import router as rules_router
from app.api.v1.inventory import router as inventory_router
from app.api.v1.sales import router as sales_router
from app.api.v1.promotions import router as promotions_router
from app.api.v1.stock_mutation import router as stock_mutation_router
from app.api.v1.clearance import router as clearance_router
from app.api.v1.initial_stock import router as initial_stock_router
from app.api.v1.runs import router as runs_router
from app.api.v1.workers import router as workers_router
from app.api.v1.events import router as events_router


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup logic
    yield
    # Shutdown logic


app = FastAPI(
    title=settings.PROJECT_NAME,
    openapi_url=f"{settings.API_V1_STR}/openapi.json",
    lifespan=lifespan,
)

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.BACKEND_CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/healthz", tags=["health"])
async def health_check():
    return {
        "status": "ok",
        "project": settings.PROJECT_NAME,
        "environment": settings.ENVIRONMENT,
    }


# Include all v1 routers
app.include_router(auth_router, prefix=settings.API_V1_STR)
app.include_router(distributors_router, prefix=settings.API_V1_STR)
app.include_router(settings_router, prefix=settings.API_V1_STR)
app.include_router(rules_router, prefix=settings.API_V1_STR)
app.include_router(inventory_router, prefix=settings.API_V1_STR)
app.include_router(sales_router, prefix=settings.API_V1_STR)
app.include_router(promotions_router, prefix=settings.API_V1_STR)
app.include_router(stock_mutation_router, prefix=settings.API_V1_STR)
app.include_router(clearance_router, prefix=settings.API_V1_STR)
app.include_router(initial_stock_router, prefix=settings.API_V1_STR)
app.include_router(runs_router, prefix=settings.API_V1_STR)
app.include_router(workers_router, prefix=settings.API_V1_STR)
app.include_router(events_router, prefix=settings.API_V1_STR)
