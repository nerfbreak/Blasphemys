# NP-Next Testing Strategy & Quality Assurance

This document defines testing standards, test layer structures, and mandatory CI/CD gates for NP-Next.

---

## 1. Test Pyramid & Coverage Requirements

```
           / \
          /   \     E2E / Playwright Integration (10%)
         /-----\
        /       \   API & Service Integration Tests (30%)
       /---------\
      /           \ Unit Tests: Domain Rules, Normalizers, Parsers (60%)
     /-------------\
```

| Layer | Focus Area | Framework / Tools | Target Coverage |
|---|---|---|---|
| **Unit** | SKU normalizer, multiplier engine, discrepancy math, parser detectors | `pytest`, `unittest` | $\ge 90\%$ |
| **Integration** | FastAPI endpoints, DB constraints, Supabase Auth JWT, ARQ queueing | `pytest-asyncio`, `httpx`, `testcontainers` | $\ge 80\%$ |
| **Worker** | Job pickup, heartbeat loop, timeout enforcement, cancellation | `pytest-asyncio`, Mock Playwright | $\ge 80\%$ |
| **E2E / Browser** | Playwright Newspage flow (login, grid interaction, confirmation) | Playwright Python, Chromium | Critical paths |

---

## 2. Mandatory Test Cases

### 2.1 Unit Tests (`packages/domain/tests/`)
- **SKU Leading Zero Tests:**
  - Verify `135428` -> `0135428`
  - Verify `137118` -> `0137118`
  - Verify `22583`  -> `022583`
  - Verify `373112` -> `0373112`
  - Verify unmapped SKUs pass through cleanly without truncation.
  - Verify SKUs `8021803` and `8021804` are preserved as valid items.
- **Multiplier Calculation Tests:**
  - Standard multiplier: `raw_qty = 10, mult = 12.0` -> `normalized_qty = 120`.
  - Missing multiplier fallback: default `1.0`.
  - Decimal precision test: check exactness without float rounding drift.
- **Discrepancy Formula Tests:**
  - Formula: $\text{Selisih} = \text{Distributor} - \text{Newspage}$.
  - Test cases: `(80, 100) -> -20`, `(120, 100) -> +20`, `(100, 100) -> 0`.
- **Parser Default Resolution Tests:**
  - SKU column default index 20.
  - Quantity header detection for `StokAkhir`, fallback to index 71.
  - Dropdown operator override taking precedence over distributor profile and defaults.

### 2.2 Integration Tests (`apps/api/tests/`)
- **Distributor Active Lock Invariant:**
  - Enqueue Run 1 for Distributor A -> Status `queued` (Success).
  - Attempt to enqueue Run 2 for Distributor A while Run 1 is active -> Verify HTTP 409 Conflict (`DISTRIBUTOR_BUSY`).
  - Enqueue Run 3 for Distributor B -> Status `queued` (Success, no cross-distributor block).
- **RBAC Endpoint Protection:**
  - Verify `OPERATOR` token cannot POST `/api/v1/distributors` (HTTP 403 Forbidden).
  - Verify `SUPERUSER` token can update multiplier rules (HTTP 200 OK).
- **Cancellation State Machine:**
  - Post cancel request on active run -> Status becomes `cancelling`.
  - Mock worker acknowledge -> Status becomes `cancelled`, lock released.

---

## 3. Running Test Suites

### Backend Unit & Integration Tests
```bash
# Run all unit tests
pytest packages/domain/tests -v

# Run API integration tests
pytest apps/api/tests -v

# Run with coverage report
pytest --cov=packages/domain --cov=apps/api --cov-report=term-missing
```

### Automation & Worker Tests
```bash
pytest workers/tests -v
```

### Frontend Typecheck & Lint
```bash
cd apps/web
pnpm typecheck
pnpm lint
```
