# NP-Next Domain & System Glossary

This glossary defines standard business and technical terminology used across NP-Next.

---

## 1. Domain & Business Terms

- **Newspage DMS (Distribution Management System):** The enterprise distribution and sales management web application operated across regional distributors.
- **Distributor:** A regional business entity operating Newspage to manage FMCG inventory, sales orders, and logistics.
- **INVT_MASTER:** The standard stock on-hand export workbook from Newspage DMS containing available stock balances per SKU.
- **SKU (Stock Keeping Unit):** Unique alphanumeric identifier representing a distinct product item in inventory.
- **Leading Zero Rule:** Data-driven prefix normalization rule used to ensure distributor SKUs match standard 6 or 7-digit Newspage master product codes.
- **Distributor SKU Multiplier:** A distributor-specific numeric factor applied to convert local inventory packaging units into standardized Newspage units before aggregation.
- **Selisih (Variance):** The calculated stock discrepancy between physical distributor stock and Newspage recorded stock ($\text{Selisih} = \text{Distributor} - \text{Newspage}$).
- **Inventory Adjustment:** The Newspage transaction that writes positive or negative adjustments to align Newspage balance with physical stock.
- **Stock Mutation:** Internal transfer of inventory between warehouse bins, locations, or status categories.
- **Promotion Claim / Comparison:** Workflow reconciling distributor trade promotion discount deductions against central Newspage promotion matrices.

---

## 2. System & Architecture Terms

- **Source of Truth:** The authoritative datastore for all persistent business entities, runs, and configuration (Supabase PostgreSQL in NP-Next).
- **Ephemeral Queue Broker:** A messaging transport used strictly for task distribution that does not retain authoritative business state (Redis / ARQ in NP-Next).
- **Active Run Invariant:** Database-enforced rule guaranteeing that at most one execution job (`queued`, `running`, `cancelling`) can exist for a distributor at any point in time.
- **Execution Snapshot:** An immutable JSONB capture of all configuration parameters, parser rules, multipliers, and timeouts frozen at the start of a run.
- **Heartbeat:** Periodic ping (every 15s) sent by active workers to report health and job progress.
- **Stale Worker Reaper:** Background cleanup process that marks unresponsive workers ($> 180\text{s}$) as offline and unlocks orphaned distributors safely.
- **Page Object Model (POM):** Design pattern isolating Newspage browser DOM selectors and interaction scripts inside dedicated classes separated from business logic.
- **Server-Sent Events (SSE):** Unidirectional real-time HTTP streaming used by FastAPI to broadcast step updates and logs to the Next.js web client.
- **SUPERUSER:** System lead role with full privileges over distributors, credentials, rules, settings, and worker monitoring.
- **OPERATOR:** Standard operational user role permitted to preview, execute, monitor, and cancel workflow automation runs.
