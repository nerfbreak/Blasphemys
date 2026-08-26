# NP-Next Architecture Decision Records (ADRs)

This document catalogs key technical and architectural decisions made for the NP-Next platform.

---

## ADR-001: Separation of PostgreSQL Source of Truth and Redis Ephemeral Queue

- **Status:** Accepted (Locked)
- **Context:** Previous legacy designs blurred the line between ephemeral queue state and authoritative business data, leading to desynchronization and phantom distributor locks when queue nodes restarted.
- **Decision:** Supabase PostgreSQL is the sole authoritative source of truth for all distributors, credentials, runs, steps, logs, and business rules. Redis is utilized strictly as an ephemeral job transport layer for ARQ.
- **Consequences:** Worker crashes or Redis restarts cannot corrupt database invariants or lose execution history.

---

## ADR-002: Distributor-Level Partial Unique Index Concurrency Control

- **Status:** Accepted (Locked)
- **Context:** We operate against 95+ regional distributors. Multiple operators can initiate jobs concurrently. Global locks prevent scaling, while client-side locks permit race conditions.
- **Decision:** Enforce a single active run per distributor strictly via a PostgreSQL partial unique index on `automation_runs(distributor_id)` where `status IN ('queued', 'running', 'cancelling')`.
- **Consequences:** Zero chance of duplicate concurrent runs on the same distributor. Parallel execution across distinct distributors operates at full capacity without cross-tenant interference.

---

## ADR-003: Playwright Worker Isolation & Teardown Lifecycle

- **Status:** Accepted (Locked)
- **Context:** Running browser automation inside API threads or frontend runtimes leads to thread starvation, memory leaks, and browser zombie processes.
- **Decision:** Playwright Chromium instances run exclusively inside dedicated Python ARQ worker processes wrapped in asynchronous context managers with strict teardown guarantees across success, failure, timeout, and cancellation.
- **Consequences:** Clean separation of concerns; zero browser memory leaks; API server remains fast and responsive.

---

## ADR-004: Data-Driven SKU Normalization & Multiplier Architecture

- **Status:** Accepted (Locked)
- **Context:** Hardcoding distributor warehouse codes, SKU prefixes, and conversion multipliers inside application code creates high maintenance overhead and release friction.
- **Decision:** Move all leading zero rules, distributor-specific multipliers, and parser defaults into configurable database tables with Superuser UI administration and immutable execution snapshots.
- **Consequences:** Operational leads can adjust rules instantly without code deployments. Historical runs remain reproducible forever via snapshots.

---

## ADR-005: Strict Two-Role RBAC Model (SUPERUSER & OPERATOR)

- **Status:** Accepted (Locked)
- **Context:** Complex permission graphs create administrative overhead and potential privilege escalation vectors in high-volume operational teams.
- **Decision:** Implement exactly two roles: `SUPERUSER` (system configuration, users, credentials, multipliers, rules, worker monitoring) and `OPERATOR` (workflow preview, execution, monitoring, history, cancellation). No intermediate `ADMIN` role.
- **Consequences:** Simple, secure, and easily verifiable authorization across frontend routes and FastAPI endpoints.
