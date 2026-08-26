# NP-Next Master Build Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build NP-Next from scratch as a production-oriented native fullstack automation platform for Newspage workflows across 95+ distributors.

**Architecture:** Next.js (TypeScript + Tailwind + shadcn/ui) frontend connected to a FastAPI Python backend, backed by Supabase PostgreSQL (source of truth) and Supabase Auth, dispatching long-running browser automation tasks to an ARQ + Redis worker pool executing Playwright automation against Newspage.

**Tech Stack:** Next.js 16.3.2, React 19.2.8, TypeScript 5.9.3, Tailwind CSS, shadcn/ui, Python 3.13, FastAPI 0.141.1, Pydantic 2.13.4, ARQ 0.28.0, Playwright Python 1.62.0, Redis 8.2.8, Supabase PostgreSQL, Supabase Auth/Storage, SSE.

**Spec:** `AGENTS.md` and `PRD.md`

## Global Constraints

- PostgreSQL is the source of truth; Redis is queue transport only.
- Strict RBAC: SUPERUSER and OPERATOR only (no ADMIN role).
- Distributor concurrency: at most 1 active run (`queued`, `running`, `cancelling`) per distributor, enforced via PostgreSQL partial unique index.
- Global Newspage login URL `https://rb-id.np.accenture.com/RB_ID/Logon.aspx` stored in `system_settings`, never hardcoded in automation/business logic.
- Distributor credentials never exposed to frontend, client storage, query params, Redis/ARQ payloads, SSE, or logs; decrypted server-side only in worker.
- Distributor warehouse dynamically loaded from `distributors.warehouse`, never hardcoded.
- SKU comparison formula: `Selisih = Distributor - Newspage` (0 = Match, non-zero = Mismatch).
- Multiplier applied before aggregation/comparison: `normalized_qty = raw_qty * multiplier`.
- EXCLUDE_PREFIX removed: `8021803` and `8021804` are normal SKUs.
- Cancellation must be real (abort ARQ -> stop worker -> cleanup Playwright -> reconcile state -> unlock distributor -> mark cancelled).
- Worker heartbeat every 15s; stale threshold 180s with automatic crash recovery.

---

### Task 1: Complete Documentation & Architecture Specs

**Files:**
- Create: `PRD.md`
- Create: `PROJECT.md`
- Create: `README.md`
- Create: `docs/ARCHITECTURE.md`
- Create: `docs/DOMAIN.md`
- Create: `docs/WORKFLOWS.md`
- Create: `docs/DATABASE.md`
- Create: `docs/API.md`
- Create: `docs/WORKERS.md`
- Create: `docs/SECURITY.md`
- Create: `docs/TESTING.md`
- Create: `docs/VERSION_POLICY.md`
- Create: `docs/DECISIONS.md`
- Create: `docs/RUNBOOK.md`
- Create: `docs/OBSERVABILITY.md`
- Create: `docs/RELEASE.md`
- Create: `docs/GLOSSARY.md`

**Interfaces:**
- Produces: System architecture contracts, domain data models, database dictionary, API contracts, and worker job signatures.

- [x] **Step 1: Write core documentation & specs**
Create comprehensive documentation according to Section 0 & Section 70 of the specification.

- [x] **Step 2: Verify documentation consistency with AGENTS.md**
Verify that all locked decisions (RBAC, distributor locking, heartbeat 15s/180s, comparison formula, technology versions) match AGENTS.md.

---

### Task 2: Database Schema & Validation Scripts

**Files:**
- Create: `infra/migrations/001_initial_schema.sql`
- Create: `infra/scripts/validate_schema.py`
- Create: `infra/scripts/seed_data.py`
- Create: `tests/test_schema_validation.py`

**Interfaces:**
- Produces: Supabase SQL initial schema containing `profiles`, `system_settings`, `distributors`, `sku_leading_zero_rules`, `distributor_sku_multipliers`, `workers`, `automation_runs`, `automation_run_items`, `automation_run_events`, `automation_run_artifacts`, `audit_logs`, partial unique indices, triggers, RLS policies, and seed data.

- [x] **Step 1: Write initial migration SQL**
Create deterministic SQL migration pasteable into Supabase SQL Editor with full RLS, indexes, constraints, and seed data.

- [x] **Step 2: Write validation script and unit tests**
Create Python script to validate SQL syntax, table definitions, foreign keys, and unique constraints.

- [x] **Step 3: Run schema validation test**
Execute schema validation test and ensure PASS.

---

### Task 3: Backend Foundation, Configuration & Security Core

**Files:**
- Create: `backend/pyproject.toml`
- Create: `backend/app/core/config.py`
- Create: `backend/app/core/security.py`
- Create: `backend/app/core/database.py`
- Create: `backend/app/core/redis.py`
- Create: `backend/app/models/domain.py`
- Create: `backend/app/schemas/auth.py`
- Create: `backend/app/schemas/distributor.py`
- Create: `backend/app/schemas/settings.py`
- Create: `backend/app/schemas/runs.py`
- Create: `backend/app/schemas/worker.py`
- Create: `tests/test_backend_core.py`

**Interfaces:**
- Consumes: Environment configuration, PostgreSQL connection, Redis connection.
- Produces: Pydantic schemas, AES encryption/decryption for credentials, JWT/Supabase auth verification dependencies, database session manager.

- [x] **Step 1: Write backend core configuration, security, and schemas**
Implement FastAPI settings, password encryption helper, database/redis pools, and core Pydantic domain models.

- [x] **Step 2: Write unit tests for config, security encryption, and schemas**
Test AES-GCM credential encryption/decryption, token verification, and model validation.

- [x] **Step 3: Verify tests pass**
Run pytest for core backend modules.

---

### Task 4: Backend Domain Services & API Endpoints

**Files:**
- Create: `backend/app/main.py`
- Create: `backend/app/api/v1/auth.py`
- Create: `backend/app/api/v1/distributors.py`
- Create: `backend/app/api/v1/settings.py`
- Create: `backend/app/api/v1/rules.py`
- Create: `backend/app/api/v1/inventory.py`
- Create: `backend/app/api/v1/sales.py`
- Create: `backend/app/api/v1/promotions.py`
- Create: `backend/app/api/v1/stock_mutation.py`
- Create: `backend/app/api/v1/clearance.py`
- Create: `backend/app/api/v1/initial_stock.py`
- Create: `backend/app/api/v1/runs.py`
- Create: `backend/app/api/v1/workers.py`
- Create: `backend/app/api/v1/events.py`
- Create: `backend/app/services/distributor_service.py`
- Create: `backend/app/services/sku_service.py`
- Create: `backend/app/services/comparison_service.py`
- Create: `backend/app/services/run_service.py`
- Create: `tests/test_api_endpoints.py`
- Create: `tests/test_domain_services.py`

**Interfaces:**
- Consumes: Backend core, schemas, database.
- Produces: Fully versioned REST API (`/api/v1/*`) and SSE endpoint (`/api/v1/events`).

- [x] **Step 1: Implement business logic services**
Implement SKU normalization with leading zero rules, multiplier computation, stock comparison (`Selisih = Distributor - Newspage`), Excel parsers, and run lifecycle manager.

- [x] **Step 2: Implement FastAPI routers**
Create all endpoints with RBAC (Superuser vs Operator) and distributor locking conflict handling (`DISTRIBUTOR_BUSY`).

- [x] **Step 3: Write and run API tests**
Test SKU normalization, multiplier application, comparison math, distributor locking invariant, and API error codes.

---

### Task 5: ARQ Worker Pool & Automation Engine

**Files:**
- Create: `workers/pyproject.toml`
- Create: `workers/app/worker.py`
- Create: `workers/app/browser/session.py`
- Create: `workers/app/browser/login.py`
- Create: `workers/app/browser/navigation.py`
- Create: `workers/app/browser/waits.py`
- Create: `workers/app/browser/screenshots.py`
- Create: `workers/app/browser/cleanup.py`
- Create: `workers/app/newspage/pages.py`
- Create: `workers/app/newspage/inventory_master.py`
- Create: `workers/app/newspage/sales.py`
- Create: `workers/app/newspage/promotion.py`
- Create: `workers/app/newspage/inventory_adjustment.py`
- Create: `workers/app/newspage/stock_mutation.py`
- Create: `workers/app/newspage/clearance.py`
- Create: `workers/app/newspage/initial_stock.py`
- Create: `workers/app/services/heartbeat.py`
- Create: `workers/app/services/cancellation.py`
- Create: `workers/app/jobs/inventory_adjustment.py`
- Create: `workers/app/jobs/sales_extraction.py`
- Create: `workers/app/jobs/promotion_sync.py`
- Create: `workers/app/jobs/stock_mutation.py`
- Create: `workers/app/jobs/clearance_stock.py`
- Create: `workers/app/jobs/initial_stock.py`
- Create: `tests/test_worker_engine.py`

**Interfaces:**
- Consumes: ARQ job dispatch, Redis queue, Supabase credentials decryption.
- Produces: Decomposed Playwright automation engine, 15s heartbeat sender, 180s stale recovery handler, real cancellation listener, and workflow job executors.

- [x] **Step 1: Implement browser lifecycle and Page Objects**
Implement Playwright session manager, login with interceptor handling, Newspage page objects, and selector abstraction.

- [x] **Step 2: Implement ARQ jobs, heartbeat, and cancellation**
Implement worker loop, 15s heartbeat runner, safe cancellation listener, and workflow job handlers.

- [x] **Step 3: Write and run worker unit/integration tests**
Verify job lifecycle, cancellation flow, and page object contracts.

---

### Task 6: Frontend App, UI Components & Dashboard Layout

**Files:**
- Create: `frontend/package.json`
- Create: `frontend/tsconfig.json`
- Create: `frontend/tailwind.config.ts`
- Create: `frontend/components.json`
- Create: `frontend/src/app/layout.tsx`
- Create: `frontend/src/app/page.tsx`
- Create: `frontend/src/app/login/page.tsx`
- Create: `frontend/src/app/dashboard/page.tsx`
- Create: `frontend/src/components/layout/sidebar.tsx`
- Create: `frontend/src/components/layout/header.tsx`
- Create: `frontend/src/components/ui/*` (shadcn primitives)
- Create: `frontend/src/lib/api-client.ts`
- Create: `frontend/src/lib/auth-context.tsx`
- Create: `frontend/src/lib/sse-client.ts`

**Interfaces:**
- Consumes: Backend `/api/v1/*` endpoints and SSE stream.
- Produces: Responsive Enterprise UI shell with dark/light mode, role-aware navigation, and authentication state management.

- [x] **Step 1: Setup Next.js workspace with Tailwind and shadcn UI primitives**
Configure Next.js, Tailwind CSS, dark/light theme provider, and core UI components (Button, Input, Table, Card, Select, Dialog, Sheet, Badge, Progress, Toast/Sonner).

- [x] **Step 2: Build auth context, API client, SSE hook, and dashboard layout**
Implement user session provider, typed API fetcher, realtime SSE subscription hook, sidebar navigation, and header with role badge and signout.

- [x] **Step 3: Build Dashboard overview page**
Implement KPI cards (Active Tasks, Standby/Busy/Offline Workers, Total Runs, Distro Status), live active bot task monitors, and recent activity logs.

---

### Task 7: Frontend Operational Pages & Admin Management

**Files:**
- Create: `frontend/src/app/distributors/page.tsx`
- Create: `frontend/src/app/distributors/new/page.tsx`
- Create: `frontend/src/app/distributors/[id]/page.tsx`
- Create: `frontend/src/app/distributors/[id]/edit/page.tsx`
- Create: `frontend/src/app/users/page.tsx`
- Create: `frontend/src/app/settings/page.tsx`
- Create: `frontend/src/app/rules/sku-formatting/page.tsx`
- Create: `frontend/src/app/rules/multipliers/page.tsx`
- Create: `frontend/src/app/workers/page.tsx`
- Create: `frontend/src/app/workers/[id]/page.tsx`
- Create: `frontend/src/app/runs/page.tsx`
- Create: `frontend/src/app/runs/[id]/page.tsx`
- Create: `frontend/src/app/audit-logs/page.tsx`

**Interfaces:**
- Consumes: Admin & management API endpoints.
- Produces: Full Superuser & Operator operational interfaces.

- [x] **Step 1: Build Distributors and Users management pages**
Create CRUD interfaces, status toggles, warehouse assignment, and role permissions enforcement.

- [x] **Step 2: Build Settings, SKU Rules, and Multipliers pages**
Create dynamic timeout, retry, and parser setting forms, SKU leading-zero table editor, and distributor multiplier manager.

- [x] **Step 3: Build Workers, Runs, and Audit Log explorer pages**
Create worker status monitor (Standby/Busy/Offline), run detail with live step timeline, item difference breakdown, artifact downloads, safe cancellation button, and audit log viewer.

---

### Task 8: Frontend Workflow Pages (6 Native Workflows)

**Files:**
- Create: `frontend/src/app/inventory-adjustment/page.tsx`
- Create: `frontend/src/app/sales-extraction/page.tsx`
- Create: `frontend/src/app/promotion-comparison/page.tsx`
- Create: `frontend/src/app/stock-mutation/page.tsx`
- Create: `frontend/src/app/clearance-stock/page.tsx`
- Create: `frontend/src/app/initial-stock/page.tsx`
- Create: `frontend/src/components/workflows/stock-preview-table.tsx`
- Create: `frontend/src/components/workflows/run-progress-dialog.tsx`

**Interfaces:**
- Consumes: Workflow-specific endpoints (`/api/v1/inventory/*`, `/api/v1/sales/*`, `/api/v1/promotions/*`, `/api/v1/stock-mutation/*`, `/api/v1/clearance/*`, `/api/v1/initial-stock/*`).
- Produces: Complete native workflow interfaces with file upload parsing, column auto-detection & override, preview review, reason code selection, and live SSE progress modals.

- [x] **Step 1: Build Inventory Adjustment page (Auto Compare & Manual Entry)**
Implement distributor selector, Excel upload, auto-mapping with dropdown overrides, difference preview (`Distributor - Newspage`), manual PAC/CAR/EA entry mode, execution trigger, and realtime execution modal.

- [x] **Step 2: Build Sales Extraction & Promotion Comparison pages**
Implement invoice date range extraction with ZIP download, and MDM SharePoint/BDP tracker upload with smart comparison (MATCH/CONFLICT/MISSING) and CSV export.

- [x] **Step 3: Build Stock Mutation, Clearance Stock, and Initial Stock pages**
Implement dual-distributor transfer with SA1-SA4 reason codes and independent locking, clearance stock negative adjustment flow, and initial stock validation skipping invalid Qty <= 0 rows.

---

### Task 9: Environment, Docker, Root Scripts & End-to-End Verification

**Files:**
- Create: `.env.example`
- Create: `docker-compose.yml`
- Create: `Dockerfile.api`
- Create: `Dockerfile.worker`
- Create: `Dockerfile.web`
- Create: `scripts/dev.ps1`
- Create: `scripts/test.ps1`
- Create: `scripts/build.ps1`
- Create: `package.json` (Root runner scripts)
- Create: `tests/test_e2e_flow.py`

**Interfaces:**
- Consumes: Entire application stack.
- Produces: Root development scripts, Docker infrastructure (Redis + API + Web + Worker), and comprehensive integration & E2E tests.

- [x] **Step 1: Create environment configurations, Dockerfiles, and compose setup**
Setup Redis, FastAPI, Next.js, and ARQ worker containers with clean secret separation.

- [x] **Step 2: Create root scripts for PowerShell and npm**
Provide cross-platform scripts for `dev`, `test`, `build`, `db:validate`, and `db:seed`.

- [x] **Step 3: Run comprehensive verification test suite**
Run all unit, integration, and E2E simulation tests, verifying zero regressions, clean typechecks, and 100% adherence to AGENTS.md rules.
