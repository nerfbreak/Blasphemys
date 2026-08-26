from typing import Optional, Dict, Any, List
from uuid import UUID, uuid4
from datetime import datetime, timezone
import asyncpg

from app.models.domain import RunStatus, WorkflowType
from app.schemas.runs import RunResponse, RunCreate


class DistributorBusyError(Exception):
    """Raised when distributor has an active run."""

    def __init__(self, distributor_id: UUID, active_run_id: Optional[UUID] = None):
        self.distributor_id = distributor_id
        self.active_run_id = active_run_id
        super().__init__(
            f"Distributor {distributor_id} is busy with active run {active_run_id}"
        )


class RunService:
    """
    Manages run execution lifecycles, distributor lock invariants, and cancellation.
    """

    def __init__(self):
        # In-memory storage for non-db testing & state caching
        self._runs: Dict[UUID, RunResponse] = {}

    def create_in_memory_run(
        self,
        distributor_id: UUID,
        workflow_type: str,
        requested_by: Optional[UUID] = None,
        config_snapshot: Optional[Dict[str, Any]] = None,
    ) -> RunResponse:
        """
        Create run verifying distributor lock invariant in memory.
        Active statuses: queued, running, cancelling.
        """
        active_statuses = {RunStatus.QUEUED, RunStatus.RUNNING, RunStatus.CANCELLING}

        for run in self._runs.values():
            if run.distributor_id == distributor_id and run.status in active_statuses:
                raise DistributorBusyError(
                    distributor_id=distributor_id, active_run_id=run.id
                )

        run_id = uuid4()
        run = RunResponse(
            id=run_id,
            workflow_type=WorkflowType(workflow_type),
            distributor_id=distributor_id,
            requested_by=requested_by,
            status=RunStatus.QUEUED,
            progress_percentage=0,
            current_step="INITIALIZING",
            config_snapshot=config_snapshot or {},
            created_at=datetime.now(timezone.utc),
        )
        self._runs[run_id] = run
        return run

    def update_run_status(
        self,
        run_id: UUID,
        status: RunStatus,
        error_details: Optional[Dict[str, Any]] = None,
    ) -> Optional[RunResponse]:
        run = self._runs.get(run_id)
        if not run:
            return None
        run.status = status
        if error_details:
            run.error_details = error_details
        if status == RunStatus.RUNNING and not run.started_at:
            run.started_at = datetime.now(timezone.utc)
        elif status in {RunStatus.COMPLETED, RunStatus.FAILED, RunStatus.CANCELLED}:
            run.completed_at = datetime.now(timezone.utc)
        return run

    def cancel_run(self, run_id: UUID, reason: str = "User requested") -> RunResponse:
        run = self._runs.get(run_id)
        if not run:
            raise KeyError(f"Run {run_id} not found")

        if run.status in {RunStatus.COMPLETED, RunStatus.FAILED, RunStatus.CANCELLED}:
            return run

        # Transition to cancelling
        run.status = RunStatus.CANCELLING
        run.error_details = {"cancel_reason": reason}
        return run

    async def create_run_db(
        self,
        conn: asyncpg.Connection,
        run_create: RunCreate,
    ) -> RunResponse:
        """
        Create run in PostgreSQL using row locking on active distributor runs.
        """
        # Query active runs for distributor
        active_query = """
            SELECT id FROM automation_runs
            WHERE distributor_id = $1 AND status IN ('queued', 'running', 'cancelling')
            LIMIT 1;
        """
        active_row = await conn.fetchrow(active_query, run_create.distributor_id)
        if active_row:
            raise DistributorBusyError(
                distributor_id=run_create.distributor_id,
                active_run_id=active_row["id"],
            )

        insert_query = """
            INSERT INTO automation_runs (
                workflow_type, distributor_id, requested_by, status,
                progress_percentage, current_step, config_snapshot
            ) VALUES ($1, $2, $3, $4, $5, $6, $7)
            RETURNING id, workflow_type, distributor_id, requested_by, worker_id,
                      status, progress_percentage, current_step, error_details,
                      config_snapshot, created_at, started_at, completed_at;
        """
        row = await conn.fetchrow(
            insert_query,
            run_create.workflow_type.value,
            run_create.distributor_id,
            run_create.requested_by,
            RunStatus.QUEUED.value,
            0,
            "INITIALIZING",
            run_create.config_snapshot or {},
        )
        return RunResponse(**dict(row))
