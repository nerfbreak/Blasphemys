# System Architecture & Topology

## 1. System Overview

NP-Next is architected as an asynchronous, event-driven system designed to eliminate cross-tenant interference and guarantee operational correctness during long-running Newspage browser automation.

```
       +-----------------------------------------------------------+
       |                      Client Browser                       |
       |  (Next.js 14+ App Router, React, Tailwind, shadcn/ui)     |
       +-----------------------------+-----------------------------+
                                     |
                         HTTP REST   |   Server-Sent Events (SSE)
                                     v
       +-----------------------------------------------------------+
       |                   FastAPI Backend API                     |
       |       - Supabase JWT Verification & RBAC Authorization    |
       |       - File Ingestion, Validation & Storage Upload       |
       |       - Execution Snapshot Generation                     |
       |       - Realtime SSE Broadcast Router                     |
       +--------------+-----------------------------+--------------+
                      |                             |
                      | Reads/Writes                | Enqueues Run ID
                      v                             v
+-------------------------------+         +-------------------------------+
|     Supabase PostgreSQL       |         |         Redis Instance        |
| - Source of Truth             |         | - ARQ Queue Broker Only       |
| - Distributors & Credentials  |         | - Ephemeral Task Payload      |
| - Multipliers & SKU Rules     |         | - Job Lock Notification       |
| - Runs, Steps, Logs & Audits  |         +---------------+---------------+
| - Concurrency Invariant Check |                         |
+---------------+---------------+                         | Dispatches Job
                ^                                         v
                |                         +-------------------------------+
                | Queries DB directly     |      ARQ Worker Fleet         |
                +-------------------------+ - Long-Running Job Processors |
                                          | - Heartbeat Loop (every 15s)  |
                                          | - Cancellation Signal Polling |
                                          | - Dynamic Timeout Contexts    |
                                          +---------------+---------------+
                                                          |
                                                          | Spawns & Controls
                                                          v
                                          +-------------------------------+
                                          |  Playwright Automation Engine |
                                          | - Chromium Headless Engine    |
                                          | - Page Object Selectors       |
                                          | - Newspage Session Management |
                                          | - Teardown / Cleanup Handler  |
                                          +---------------+---------------+
                                                          |
                                                          | Automated HTTPS
                                                          v
                                          +-------------------------------+
                                          |    Newspage Enterprise DMS    |
                                          +-------------------------------+
```

---

## 2. Component Boundaries & Responsibilities

### 2.1 Frontend Layer (`apps/web`)
- **Technology:** Next.js (App Router), TypeScript, Tailwind CSS, shadcn/ui.
- **Responsibilities:**
  - Authenticate users against Supabase Auth and transmit Bearer tokens.
  - Render high-density, accessible UI supporting both Light and Dark enterprise modes.
  - Provide preview and interactive dropdown overrides for Excel parsing.
  - Listen to backend SSE channels to render live step-by-step progress and logs.
  - Present immediate user feedback with standard states: `loading`, `empty`, `error`, `success`, `disabled`, and `retry`.
- **Strict Boundary Rules:**
  - Never execute browser automation scripts.
  - Never parse business logic or compute reconciliation discrepancies locally.
  - Never handle or expose raw distributor passwords.

### 2.2 API Orchestration Layer (`apps/api`)
- **Technology:** FastAPI, Pydantic v2, Python 3.11+.
- **Responsibilities:**
  - Authenticate requests via Supabase JWT and enforce `SUPERUSER` vs `OPERATOR` roles.
  - Validate file payloads (MIME, structure, sheet integrity).
  - Snapshot execution context (parser settings, multipliers, SKU rules, timeouts) into PostgreSQL.
  - Check distributor availability and atomically transition run status to `queued`.
  - Enqueue lightweight job payloads (`run_inventory_adjustment(run_id)`) to Redis.
  - Stream real-time run progress to connected frontend clients via SSE.
- **Strict Boundary Rules:**
  - Never store plaintext secrets or heavy payload blobs inside Redis.
  - Never run long-running Playwright browser processes within the API thread pool.

### 2.3 Domain & Persistence Layer (`packages/domain`, `packages/database`)
- **Technology:** PostgreSQL (Supabase), SQLAlchemy / asyncpg, Pure Python Domain Services.
- **Responsibilities:**
  - Authoritative persistence for all domain models, runs, steps, logs, and audit trails.
  - SKU formatting via dynamic `sku_leading_zero_rules`.
  - Multiplier application via `distributor_sku_multipliers`.
  - Difference reconciliation formula: `Selisih = Distributor - Newspage`.
  - Enforce concurrency invariants via database constraints.

### 2.4 Worker & Automation Layer (`workers/arq_worker`, `packages/automation`)
- **Technology:** ARQ, Redis, Playwright for Python.
- **Responsibilities:**
  - Consume job requests from Redis queue.
  - Pull execution run context and decrypted credentials directly from PostgreSQL.
  - Maintain 15-second heartbeat ping into `worker_heartbeats` table.
  - Launch isolated Playwright Chromium browser contexts.
  - Execute automated navigation, data input, and reconciliation verification against Newspage.
  - Guarantee browser context teardown across success, failure, timeout, and cancellation.
  - Safely release distributor locks upon completion or failure.

---

## 3. Concurrency & Locking Model

### 3.1 Invariant: Single Active Run per Distributor
A distributor may have at most **one** active automation run at any given moment. Active states are:
- `queued`
- `running`
- `cancelling`

### 3.2 Database Enforcement
Enforced at the PostgreSQL level via a partial unique index:
```sql
CREATE UNIQUE INDEX idx_unique_active_distributor_run 
ON automation_runs (distributor_id) 
WHERE status IN ('queued', 'running', 'cancelling');
```

If a second job is enqueued for an active distributor, the transaction is rejected with HTTP `409 Conflict` and error code `DISTRIBUTOR_BUSY`.

### 3.3 Multi-Distributor Parallelism
Distributors are strictly isolated:
- Active execution on Distributor A has zero locking impact on Distributor B, C, or D.
- The system supports simultaneous execution across 95+ distributors bound only by worker concurrency limits.
- Never establish global system-wide execution locks.

---

## 4. Real Cancellation Lifecycle

Cancellation is an explicit, multi-stage state machine that guarantees browser processes terminate before database locks release.

```
+-------------------------------------------------------------+
|                 User Triggers Cancel Action                 |
+------------------------------+------------------------------+
                               |
                               v
+-------------------------------------------------------------+
|       API Transitions Run Status to 'cancelling' in DB      |
+------------------------------+------------------------------+
                               |
                               v
+-------------------------------------------------------------+
|            ARQ Enqueues / Worker Polls Cancel Flag          |
+------------------------------+------------------------------+
                               |
                               v
+-------------------------------------------------------------+
|          Worker Aborts Active Playwright Execution          |
+------------------------------+------------------------------+
                               |
                               v
+-------------------------------------------------------------+
|        Guaranteed Playwright Context & Browser Teardown     |
+------------------------------+------------------------------+
                               |
                               v
+-------------------------------------------------------------+
|       Worker Reconciles State & Sets Run to 'cancelled'     |
+------------------------------+------------------------------+
                               |
                               v
+-------------------------------------------------------------+
|               Distributor Lock Safely Released              |
+-------------------------------------------------------------+
```

---

## 5. Dynamic Timeout Strategy

Timeouts are configured dynamically per run snapshot to avoid rigid hardcoded failures.

| Timeout Type | Configurable Range | Default Setting | Scope / Purpose |
|---|---|---|---|
| **Navigation Timeout** | 60s – 180s+ | 120s | Page transitions, ASP.NET postbacks, heavy grid loads |
| **Action Timeout** | 15s – 60s+ | 30s | Element clicks, inputs, modal confirmations |
| **Overall Job Timeout** | 15m – 90m+ | 45m | Maximum cumulative execution duration for full workbook |
| **Worker Stale Timeout** | 120s – 300s | 180s | Background reaper threshold based on 15s heartbeats |
