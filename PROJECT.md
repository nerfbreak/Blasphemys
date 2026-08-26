# NP-Next System Overview & Project Charter

## Project Identification
- **Project Name:** NP-Next
- **Repository:** Blasphemys / NP-Next
- **Current Version:** 1.0.0
- **Status:** Active Native Development

---

## 1. Vision & Architecture Philosophy

NP-Next is built on strict engineering invariants designed for bulletproof operational automation against enterprise Newspage legacy interfaces:

1. **PostgreSQL is Source of Truth:** All workflow state, run logs, worker registrations, distributor registries, and business rules reside authoritatively in Supabase PostgreSQL.
2. **Redis as Ephemeral Transport:** Redis powers ARQ job queues exclusively. No authoritative business logic, configuration, or run state lives solely in Redis keys.
3. **Strict Domain Boundaries:**
   - Frontend (`Next.js / React / TypeScript / Tailwind / shadcn/ui`): Pure presentation and interactive user experience. Zero business calculation or browser automation logic.
   - API (`FastAPI / Pydantic`): Transport, authentication, authorization (RBAC), and workflow orchestration.
   - Domain Services: Pure business calculation (SKU normalization, multiplier application, Excel parsing, comparison logic).
   - Worker Fleet (`ARQ / Python / Playwright`): Long-running browser automation, Newspage session interaction, file ingestion, teardown, and heartbeat telemetry.

---

## 2. Directory Layout Standard

```
Blasphemys/
├── PRD.md
├── PROJECT.md
├── README.md
├── AGENTS.md
├── docs/
│   ├── ARCHITECTURE.md
│   ├── DOMAIN.md
│   ├── WORKFLOWS.md
│   ├── DATABASE.md
│   ├── API.md
│   ├── WORKERS.md
│   ├── SECURITY.md
│   ├── TESTING.md
│   ├── VERSION_POLICY.md
│   ├── DECISIONS.md
│   ├── RUNBOOK.md
│   ├── OBSERVABILITY.md
│   ├── RELEASE.md
│   └── GLOSSARY.md
├── apps/
│   ├── web/                     # Next.js 14+ Frontend (App Router)
│   └── api/                     # FastAPI Backend Application
├── packages/
│   ├── domain/                  # Pure Python domain logic & calculation engines
│   ├── database/                # Supabase PostgreSQL client, migrations, models
│   └── automation/              # Playwright page objects and Newspage drivers
└── workers/
    └── arq_worker/              # ARQ task definitions and worker process runner
```

---

## 3. Technology Stack Reference

| Component | Technology | Version / Spec |
|---|---|---|
| Frontend Framework | Next.js / React / TypeScript | Next.js 14.2+ (App Router), TS 5.4+ |
| Styling & UI Primitives | Tailwind CSS & shadcn/ui | Tailwind 3.4+, Radix UI |
| Backend API | FastAPI | Python 3.11+, Pydantic v2 |
| Task Queue & Broker | ARQ & Redis | Redis 7.2+, ARQ 0.25+ |
| Automation Engine | Playwright for Python | Playwright 1.44+ (Chromium) |
| Database & Auth | Supabase PostgreSQL & Auth | PostgreSQL 15+, Supabase Auth JWT |
| Storage | Supabase Storage | Private S3-compatible buckets |
| Realtime Updates | Server-Sent Events (SSE) | Native FastAPI StreamingResponse |
