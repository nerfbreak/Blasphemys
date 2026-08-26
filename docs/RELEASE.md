# NP-Next Release Management & Deployment Guide

---

## 1. Release Lifecycle & Git Strategy

```
feature/*  ---->  develop  ---->  staging  ---->  main (Production Tag vX.Y.Z)
```

- **Branching Policy:**
  - `main`: Always deployable production code. Protected branch.
  - `develop`: Integration branch for verified feature PRs.
  - `feature/*`: Short-lived feature branches branched off `develop`.
  - Direct commits to `main` and `develop` are strictly prohibited.

---

## 2. Pre-Release Verification Checklist

Before tagging and releasing any version of NP-Next, verify:

- [ ] **Unit Tests:** `pytest packages/domain/tests` (100% pass, $\ge 90\%$ coverage).
- [ ] **Integration Tests:** `pytest apps/api/tests` (100% pass).
- [ ] **Worker Verification:** `pytest workers/tests` (100% pass).
- [ ] **Frontend Lint & Types:** `pnpm lint && pnpm typecheck` (0 errors).
- [ ] **Database Migrations:** All SQL migrations tested idempotently on staging DB.
- [ ] **Documentation:** `VERSION_POLICY.md` and release notes updated.
- [ ] **Security Review:** No credentials, tokens, or plaintext secrets in codebase or commits.

---

## 3. Production Deployment Architecture

```
[Cloudflare CDN / Edge]
        |
        v
+-----------------------+     +-----------------------+     +-----------------------+
|  Next.js 14 Web App   |     |    FastAPI API App    |     |  ARQ Worker Cluster   |
|  (Vercel / Container) |     |  (Container Service)  |     |  (Worker Auto-Scale)  |
+-----------+-----------+     +-----------+-----------+     +-----------+-----------+
            |                             |                             |
            +-----------------------------+-----------------------------+
                                          |
                        +-----------------+-----------------+
                        |                                   |
                        v                                   v
             +---------------------+             +---------------------+
             |  Supabase Postgres  |             |  Managed Redis 7.2  |
             |   (Source of Truth) |             |  (ARQ Job Broker)   |
             +---------------------+             +---------------------+
```

---

## 4. Rollback Plan

If a critical incident or regression occurs post-deployment:

1. **Roll Back Frontend / API Service:** Revert container image or Vercel deployment to previous stable tag ($v_{n-1}$).
2. **Roll Back Workers:** Restart ARQ workers with previous container version to ensure Playwright automation compatibility.
3. **Database Migration Safety:** Migrations must follow the expand/contract pattern. Never run destructive column drops in the same release as application changes.
4. **Post-Mortem:** Document root cause in `docs/DECISIONS.md` or incident review notes.
