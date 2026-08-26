# NP-Next Versioning & Dependency Policy

---

## 1. Locked Core Technology Versions

To prevent breaking changes and ensure cross-platform stability across the multi-distributor automation cluster, core runtime versions are strictly locked.

| Component / Runtime | Locked Version | Rationale |
|---|---|---|
| **Python** | `3.11.x` | Stable async performance, full Playwright and ARQ compatibility |
| **Node.js** | `20.x LTS` | LTS engine for Next.js App Router and Tailwind compiler |
| **Next.js** | `14.2.x` | Production-proven App Router, React Server Components stability |
| **FastAPI** | `0.111.x` | Pydantic v2 high-performance schema serialization |
| **Pydantic** | `2.7.x` | Type safety and validation speed |
| **Playwright Python**| `1.44.x` | Chromium headless browser stability and selector resilience |
| **ARQ** | `0.25.x` | Lightweight asyncio Redis job queue |
| **Redis Server** | `7.2.x` | Low-latency pub/sub and atomic primitives |
| **PostgreSQL** | `15.x+` (Supabase) | JSONB index support, partial unique index concurrency control |

---

## 2. Upgrade Process & Governance

Upgrades to locked frameworks or major dependencies are never performed casually. Any change requires:

1. **Document Justification:** Issue ticket detailing bug fix, performance gain, or security vulnerability.
2. **Compatibility Verification:** Pass full automated test suite (Unit, Integration, Playwright E2E).
3. **Policy Update:** Update this `VERSION_POLICY.md` file.
4. **Lockfile Commit:** Update `package-lock.json` / `pnpm-lock.yaml` and `requirements.lock`.
5. **Staging Smoke Test:** Verification against live test Newspage staging instances.

---

## 3. Semantic Versioning for NP-Next Releases

NP-Next releases follow Semantic Versioning (`MAJOR.MINOR.PATCH`):
- `MAJOR`: Fundamental architectural changes, database schema breaking alterations requiring full migration, or major Newspage UI workflow overhauls.
- `MINOR`: Addition of new automated workflows (e.g. Sales Extraction), new reporting modules, or major rule engine additions.
- `PATCH`: Bug fixes, selector adjustments for minor Newspage DOM tweaks, performance enhancements, and security patches.
