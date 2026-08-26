import asyncio
import json
from uuid import UUID
from datetime import datetime, timezone
from fastapi import APIRouter, Depends, Request, status
from fastapi.responses import StreamingResponse

from app.api.deps import get_current_user, TokenPayload

router = APIRouter(prefix="/events", tags=["events"])


async def event_generator(request: Request, run_id: Optional_UUID = None):
    """
    Stream Server-Sent Events (SSE) for realtime run status, step updates, logs, and progress.
    """
    # Send initial connected event
    init_data = json.dumps(
        {"event": "connected", "timestamp": datetime.now(timezone.utc).isoformat()}
    )
    yield f"event: ping\ndata: {init_data}\n\n"

    # Simulate event lifecycle stream for testing or connect to Redis pubsub
    for i in [25, 50, 75, 100]:
        if await request.is_disconnected():
            break
        await asyncio.sleep(0.01)
        data = json.dumps({"percentage": i, "current_step": f"STEP_{i}"})
        yield f"event: progress\ndata: {data}\n\n"

    final_data = json.dumps(
        {"status": "completed", "completed_at": datetime.now(timezone.utc).isoformat()}
    )
    yield f"event: run_completed\ndata: {final_data}\n\n"


Optional_UUID = UUID | None


@router.get("", response_class=StreamingResponse)
async def global_event_stream(
    request: Request,
    current_user: TokenPayload = Depends(get_current_user),
):
    """
    Global Server-Sent Events stream.
    """
    return StreamingResponse(
        event_generator(request),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
            "Content-Type": "text/event-stream",
        },
    )


@router.get("/runs/{run_id}/stream", response_class=StreamingResponse)
async def run_event_stream(
    run_id: UUID,
    request: Request,
    current_user: TokenPayload = Depends(get_current_user),
):
    """
    Run-specific Server-Sent Events stream.
    """
    return StreamingResponse(
        event_generator(request, run_id=run_id),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
            "Content-Type": "text/event-stream",
        },
    )
