# NP-Next Product Requirements Document (PRD)

## 1. Executive Summary

NP-Next is a mission-critical, enterprise automation platform designed to operate Newspage Distribution Management System (DMS) workflows across 95+ Indonesian regional distributors. The platform replaces fragile legacy desktop scripts and monolithic Streamlit apps with a robust fullstack architecture featuring asynchronous job execution, resilient browser automation, data pipeline validation, and real-time operational observability.

---

## 2. Problem Statement & Objectives

### 2.1 Problem Statement
Operating Newspage across 95+ distributor instances manually or via brittle desktop scripts introduces:
- High human error rate in Excel parsing, SKU mapping, multiplier application, and discrepancy calculation.
- Operator bottlenecks and inability to run multi-distributor workflows concurrently.
- Lack of auditability, credential security risks, and ghost states on worker failure.
- Inability to safely cancel and recover active browser automation sessions.

### 2.2 Core Objectives
- **Centralized Operational Hub:** Single web portal for Superusers and Operators to execute and monitor distribution tasks.
- **Data Integrity Guarantee:** PostgreSQL as the single source of truth for configuration, historical snapshots, and execution state.
- **Concurrency Isolation:** Independent concurrency per distributor (distributor-level lock invariant) allowing parallel multi-distributor runs.
- **Fail-Safe Browser Automation:** Fully headless, structured Playwright automation running in worker processes with verified lifecycle teardown and cancellation.
- **Zero-Loss Data Reconciliation:** Dynamic column detection, verified SKU normalization, distributor-specific multipliers, and exact difference calculations (`Selisih = Distributor - Newspage`).

---

## 3. User Personas & RBAC

NP-Next strictly implements two user roles. No general `ADMIN` role exists.

| Role | Target Persona | Scope of Control |
|---|---|---|
| **SUPERUSER** | Operations Lead, Platform Admin | User management, distributor registry & credentials, warehouse mappings, parser profile overrides, SKU leading zero rules, multiplier rules, system settings, worker monitoring, run management, full audit logs. |
| **OPERATOR** | Operational Staff | Workflow execution (upload files, configure run parameters, preview discrepancies, trigger runs), real-time run monitoring, execution history inspection, permitted cancellation of own or active runs. |

---

## 4. Key Functional Modules & Workflows

### 4.1 System Modules
1. **Authentication & Authorization:** Supabase Auth JWT integration with backend FastAPI role verification.
2. **Distributor Management:** Registry of 95+ distributors with dynamic warehouse mappings, parser overrides, encrypted credential storage.
3. **Rule Engines:**
   - **SKU Leading Zero Rules:** Table-driven prefix formatting (e.g., `135428` -> `0135428`). Normalizes legacy SKUs (`8021803`, `8021804` are normal, never excluded).
   - **Distributor SKU Multipliers:** Distributor + SKU specific multiplier mappings applied *before* aggregation and comparison.
   - **Parser Overrides & Global Defaults:** Automatic detection with global defaults (SKU: index 20; Qty: header `StokAkhir` / index 71) and Superuser/Operator dropdown overrides.
4. **Automation Run Engine:** Centralized run execution via ARQ + Redis job transport with Playwright worker execution, live SSE progress streaming, and step snapshots.
5. **Operational Monitoring:** Real-time worker health (15s heartbeat, 180s stale threshold), active job tracking, run step logs, and complete audit trails.

### 4.2 Supported Workflows
1. **Inventory Adjustment:** Upload distributor stock file, auto-detect columns, fetch Newspage INVT_MASTER, normalize SKUs, filter warehouse & active items, apply multipliers, aggregate quantities, calculate difference (`Distributor - Newspage`), preview, and execute Playwright adjustment for mismatch rows.
2. **Sales Extraction:** Automated retrieval of sales invoices, orders, and distributor sales summaries for specified date ranges.
3. **Promotion Comparison:** Reconciliation of distributor promotion claims against Newspage trade promotion master records.
4. **Stock Mutation:** Extraction and verification of stock movement transactions across warehouse bins.
5. **Clearance Stock:** Tracking and adjusting near-expiry and clearance inventory batches.
6. **Initial Stock:** Bulk upload and verification of starting inventory baselines during distributor onboarding or system initialization.

---

## 5. Non-Functional Requirements

### 5.1 Performance & Scalability
- Concurrently execute jobs across distinct distributors up to worker pool capacity without cross-tenant interference.
- Process distributor Excel files up to 50MB (100,000+ rows) within 5 seconds during preview parsing.
- SSE stream updates dispatched within 100ms of worker step transition.

### 5.2 Reliability & Fault Tolerance
- **Database Invariant:** Max 1 active run (`queued`, `running`, `cancelling`) per distributor enforced by PostgreSQL unique index.
- **Worker Crash Recovery:** Background reaper flags workers stale if heartbeat exceeds 180 seconds, unlocks associated distributors safely, and transitions stranded runs to `failed` or `cancelled`.
- **True Cancellation:** Graceful browser context teardown, process abort, and worker state reconciliation before unlocking distributor.

### 5.3 Security & Compliance
- AES-256-GCM encryption for all distributor Newspage passwords at rest in PostgreSQL.
- Passwords decrypted exclusively inside worker memory during Playwright login; never sent over frontend APIs or stored in Redis queue payloads.
- Complete immutable audit logging for all credential changes, configuration updates, and execution triggers.

---

## 6. Success Metrics
- 0% distributor lock desynchronization incidents.
- 100% data fidelity in inventory adjustment calculation compared against verified legacy outputs.
- Sub-minute operational latency for job dispatch and status reflection.
- 99.9% worker recovery rate on network interruption or remote Newspage downtime.
