# NP-Next

Native fullstack automation platform for operating Newspage workflows across 95+ Indonesian regional distributors.

---

## Key Highlights

- **Enterprise Reliability:** Eliminates legacy desktop automation and Streamlit fragility with an asynchronous, queue-driven backend.
- **Strict Concurrency Controls:** Single active automation run per distributor enforced at the PostgreSQL database level.
- **Decomposed Playwright Automation:** Clean Page Object Model isolation, dynamic timeout budgets, and guaranteed browser context cleanup.
- **Robust Reconciliation Pipeline:** Data-driven SKU normalization (`sku_leading_zero_rules`), distributor multipliers, flexible column detection, and exact variance calculation (`Selisih = Distributor - Newspage`).
- **Real-Time Observability:** Real-time Server-Sent Events (SSE) progress streaming, worker heartbeat monitoring (15s ping, 180s timeout), and complete execution snapshots.

---

## Architecture at a Glance

```
Browser (Next.js + shadcn/ui)
       ↓ (HTTPS / SSE)
FastAPI Backend (Auth & RBAC)
       ↓ (SQL / Transactions)
PostgreSQL (Source of Truth)
       ↓ (Enqueue Job ID)
ARQ + Redis (Queue Transport Only)
       ↓ (Job Pickup)
Python Automation Worker
       ↓ (Playwright Engine)
Newspage Distribution System
```

---

## Quick Start Guide

### Prerequisites
- Node.js 20+ & pnpm
- Python 3.11+
- Redis 7.2+
- Supabase project or local PostgreSQL instance

### 1. Environment Setup
Copy example environment configuration files:
```bash
cp apps/web/.env.example apps/web/.env.local
cp apps/api/.env.example apps/api/.env
```

### 2. Backend Installation & Run
```bash
# In backend root
python -m venv .venv
source .venv/bin/activate  # or .venv\Scripts\Activate.ps1 on Windows
pip install -r requirements.txt

# Run FastAPI Server
uvicorn apps.api.main:app --reload --port 8000
```

### 3. Worker Fleet Start
```bash
# Run ARQ worker
arq workers.arq_worker.WorkerSettings
```

### 4. Frontend Installation & Run
```bash
# In frontend root
cd apps/web
pnpm install
pnpm dev
```

---

## Documentation Index

Comprehensive engineering and operational specifications are available in [`docs/`](./docs/):
- [`docs/ARCHITECTURE.md`](./docs/ARCHITECTURE.md) - System topology, component boundaries, and concurrency model.
- [`docs/DOMAIN.md`](./docs/DOMAIN.md) - Core business logic, SKU rules, multipliers, and comparison formulas.
- [`docs/WORKFLOWS.md`](./docs/WORKFLOWS.md) - End-to-end specifications for all 6 automated workflows.
- [`docs/DATABASE.md`](./docs/DATABASE.md) - Relational schema, indexes, constraints, and audit tables.
- [`docs/API.md`](./docs/API.md) - REST API routes, schemas, error codes, and SSE streaming contracts.
- [`docs/WORKERS.md`](./docs/WORKERS.md) - ARQ job lifecycles, worker heartbeats, and cancellation handling.
- [`docs/SECURITY.md`](./docs/SECURITY.md) - Auth, RBAC, password encryption, and secret management.
- [`docs/TESTING.md`](./docs/TESTING.md) - Test strategy, unit/integration suites, and Playwright verification.
- [`docs/DECISIONS.md`](./docs/DECISIONS.md) - Architectural Decision Records (ADRs).
- [`docs/RUNBOOK.md`](./docs/RUNBOOK.md) - Operations, incident triage, and worker recovery guides.
- [`docs/OBSERVABILITY.md`](./docs/OBSERVABILITY.md) - Metrics, structured logging, tracing, and alerting.
- [`docs/RELEASE.md`](./docs/RELEASE.md) - Release process and deployment checklists.
- [`docs/GLOSSARY.md`](./docs/GLOSSARY.md) - Domain and system terminology definitions.
