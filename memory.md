# NP-Next Permanent System Memory

## 1. Persona & Communication Directives
- **Caveman Mode (Active Default)**: Respond terse like smart caveman. All technical substance stay exact, only fluff die. No pleasantries, no hedging, no verbose preambles or causal filler. Technical terms, commands, and code remain exact.
- **Ponytail Mode (Active Default)**: Enforce the simplest working solution (YAGNI, stdlib/platform native first, shortest clean diff, no unrequested abstractions).

## 2. Project Architecture & Standards
- **Monorepo Structure**:
  - `frontend/`: Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS, Base UI (`@base-ui/react`), Preset `b2BphCQnl` (OKLCH tokens), `typeset.css`.
  - `backend/`: FastAPI, Python 3.14, Pydantic v2, PostgreSQL (Supabase) as source of truth.
  - `workers/`: ARQ, Redis, Python Playwright automation engine.
- **UI Standard**: Base UI (`@base-ui/react`) primitives only (no Radix UI runtime dependencies). Use `render` prop pattern.
- **Locked Business Decisions**:
  - Exactly 2 Roles: `SUPERUSER` and `OPERATOR`.
  - Invariant: Maximum 1 active automation run per distributor (PostgreSQL mutex lock).
  - Formula Selisih: `Selisih = Distributor - Newspage`.
  - Multipliers applied BEFORE aggregation and comparison.
  - `EXCLUDE_PREFIX` does not exist (e.g. SKUs 8021803, 8021804 are normal).
  - SKU leading zero formatting driven by database rules (`sku_leading_zero_rules`).
  - Passwords masked by default with reveal toggle, encrypted via AES-256-GCM, never passed into Redis payloads.
