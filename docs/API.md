# NP-Next REST API & Realtime Streaming Specification

The NP-Next API is built with FastAPI and strictly adheres to REST principles with Server-Sent Events (SSE) for realtime updates.

---

## 1. Authentication & Security Headers

All requests require Supabase Auth Bearer JWT tokens in the `Authorization` header:
```http
Authorization: Bearer <supabase_jwt_token>
```
Role claims (`SUPERUSER` / `OPERATOR`) inside the JWT are extracted and verified on every endpoint using FastAPI dependency injection (`Depends(require_role(...))`).

---

## 2. API Endpoints Reference

### 2.1 Authentication & Profile
- `GET /api/v1/auth/me`
  - Returns current user profile, assigned role (`SUPERUSER` or `OPERATOR`), and permissions.

### 2.2 Distributor Management (SUPERUSER Only for Mutations)
- `GET /api/v1/distributors`
  - Query params: `page`, `limit`, `search`, `is_active`.
  - Returns list of distributors (encrypted passwords redacted).
- `POST /api/v1/distributors` (SUPERUSER)
  - Create new distributor (name, code, username, password, warehouse, parser_override).
- `GET /api/v1/distributors/{id}`
  - Retrieve single distributor details.
- `PUT /api/v1/distributors/{id}` (SUPERUSER)
  - Update distributor properties or rotate password.
- `DELETE /api/v1/distributors/{id}` (SUPERUSER)
  - Soft delete / deactivate distributor.

### 2.3 SKU Rules & Multipliers (SUPERUSER Only for Mutations)
- `GET /api/v1/rules/leading-zeros` - List leading zero prefix rules.
- `POST /api/v1/rules/leading-zeros` - Create leading zero prefix rule.
- `DELETE /api/v1/rules/leading-zeros/{id}` - Delete leading zero rule.
- `GET /api/v1/rules/multipliers` - List distributor SKU multipliers.
- `POST /api/v1/rules/multipliers` - Upsert distributor SKU multiplier.
- `DELETE /api/v1/rules/multipliers/{id}` - Delete multiplier rule.

### 2.4 Inventory Adjustment & Workflow Operations
- `POST /api/v1/workflows/inventory-adjustment/preview`
  - Multipart form upload: `file: UploadFile`, `distributor_id: UUID`, optional parser overrides.
  - Returns calculated discrepancy table (`Distributor Stock`, `Newspage Stock`, `Selisih`, `Status`).
- `POST /api/v1/workflows/inventory-adjustment/execute`
  - Body: `{ distributor_id, file_id, parsed_rows, overrides }`.
  - Atomically creates run in `queued` state, locks distributor, enqueues ARQ job.
  - Returns `202 Accepted` with `run_id`.
- `POST /api/v1/workflows/sales-extraction/execute`
  - Body: `{ distributor_id, start_date, end_date, extraction_type }`.
- `POST /api/v1/workflows/promotion-comparison/execute`
  - Multipart form upload claim file + execute promo comparison.

### 2.5 Run Lifecycle & Cancellation
- `GET /api/v1/runs`
  - Query params: `status`, `distributor_id`, `workflow_type`, `limit`, `offset`.
- `GET /api/v1/runs/{id}`
  - Full run status, progress, current step, configuration snapshot, and errors.
- `POST /api/v1/runs/{id}/cancel`
  - Initiates graceful cancellation. Transitions status to `cancelling`. Signals worker.

### 2.6 Worker Fleet & Observability
- `GET /api/v1/workers` (SUPERUSER)
  - List registered workers, status (`standby`, `busy`, `offline`), last heartbeat time.
- `GET /api/v1/audit-logs` (SUPERUSER)
  - Audit trails for configuration changes, user logins, and run executions.

---

## 3. Realtime Server-Sent Events (SSE) Protocol

Clients stream real-time updates without polling via:
```http
GET /api/v1/runs/{id}/stream
Accept: text/event-stream
```

### 3.1 Event Format
```
event: step_update
data: {"step": "LOGIN", "status": "completed", "progress": 25, "timestamp": "2026-08-25T10:00:05Z"}

event: log
data: {"level": "INFO", "message": "Successfully authenticated distributor JKT-01", "timestamp": "2026-08-25T10:00:06Z"}

event: progress
data: {"percentage": 60, "current_step": "INPUT_ADJUSTMENT_GRID"}

event: run_completed
data: {"status": "completed", "completed_at": "2026-08-25T10:02:15Z", "total_rows_adjusted": 42}
```

---

## 4. Structured Error Response Schema

All errors follow a unified JSON payload:
```json
{
  "error": {
    "code": "DISTRIBUTOR_BUSY",
    "category": "distributor",
    "message": "Distributor has an active run currently in progress.",
    "details": {
      "distributor_id": "4a76c764-cf3d-4780-9943-85f00eec2856",
      "active_run_id": "9bb72a08-e87f-4422-9218-356b72a6bca2",
      "status": "running"
    }
  }
}
```

### Standard Error Codes
- `DISTRIBUTOR_BUSY`: HTTP 409 Conflict.
- `PARSER_ERROR`: HTTP 422 Unprocessable Entity.
- `SKU_NORMALIZATION_FAILED`: HTTP 400 Bad Request.
- `NEWSPAGE_AUTH_FAILED`: HTTP 502 Bad Gateway.
- `TIMEOUT_EXCEEDED`: HTTP 504 Gateway Timeout.
- `UNAUTHORIZED_ROLE`: HTTP 403 Forbidden.
