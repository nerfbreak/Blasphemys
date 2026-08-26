# NP-Next Database Architecture & Schema Reference

PostgreSQL (via Supabase) is the single authoritative source of truth for NP-Next. Redis is used solely for ARQ queue broker transport.

---

## 1. Relational Schema Diagram (ERD)

```
+------------------------------------+          +------------------------------------+
|            distributors            | 1      * |    distributor_sku_multipliers     |
|------------------------------------|----------|------------------------------------|
| id: UUID (PK)                      |          | id: UUID (PK)                      |
| name: VARCHAR(255)                 |          | distributor_id: UUID (FK)          |
| code: VARCHAR(64) UNIQUE           |          | sku: VARCHAR(64)                   |
| username: VARCHAR(128)             |          | multiplier: NUMERIC(10,4)          |
| encrypted_password: BYTEA          |          | created_at: TIMESTAMPTZ            |
| warehouse: VARCHAR(64)             |          | updated_at: TIMESTAMPTZ            |
| is_active: BOOLEAN                 |          +------------------------------------+
| parser_override: JSONB             |
| created_at: TIMESTAMPTZ            |          +------------------------------------+
| updated_at: TIMESTAMPTZ            |          |       sku_leading_zero_rules       |
+------------------------------------+          |------------------------------------|
                  | 1                           | id: UUID (PK)                      |
                  |                             | prefix: VARCHAR(32) UNIQUE         |
                  | has many                    | target_length: INTEGER             |
                  v *                           | is_active: BOOLEAN                 |
+------------------------------------+          | created_at: TIMESTAMPTZ            |
|          automation_runs           |          +------------------------------------+
|------------------------------------|
| id: UUID (PK)                      |          +------------------------------------+
| workflow_type: VARCHAR(64)         | 1      * |             run_steps              |
| distributor_id: UUID (FK)          |----------|------------------------------------|
| requested_by: UUID (FK -> auth)    |          | id: UUID (PK)                      |
| worker_id: UUID (FK -> workers)    |          | run_id: UUID (FK)                  |
| status: run_status_enum            |          | step_name: VARCHAR(128)            |
| progress_percentage: INTEGER       |          | status: step_status_enum           |
| current_step: VARCHAR(128)         |          | started_at: TIMESTAMPTZ            |
| config_snapshot: JSONB             |          | completed_at: TIMESTAMPTZ          |
| error_details: JSONB               |          | details: JSONB                     |
| created_at: TIMESTAMPTZ            |          +------------------------------------+
| started_at: TIMESTAMPTZ            |
| completed_at: TIMESTAMPTZ          |          +------------------------------------+
+------------------------------------+ 1      * |              run_logs              |
                  | 1                |----------|------------------------------------|
                  |                  |          | id: BIGSERIAL (PK)                 |
                  | has many         |          | run_id: UUID (FK)                  |
                  v *                |          | level: VARCHAR(16)                 |
+------------------------------------+          | message: TEXT                      |
|           run_artifacts            |          | context: JSONB                     |
|------------------------------------|          | created_at: TIMESTAMPTZ            |
| id: UUID (PK)                      |          +------------------------------------+
| run_id: UUID (FK)                  |
| artifact_type: VARCHAR(64)         |          +------------------------------------+
| storage_path: TEXT                 |          |          worker_heartbeats         |
| file_size: BIGINT                  |          |------------------------------------|
| created_at: TIMESTAMPTZ            |          | worker_id: UUID (PK)               |
+------------------------------------+          | hostname: VARCHAR(255)             |
                                                | status: worker_status_enum         |
+------------------------------------+          | current_job_id: UUID               |
|             audit_logs             |          | last_heartbeat_at: TIMESTAMPTZ     |
|------------------------------------|          | metadata: JSONB                    |
| id: BIGSERIAL (PK)                 |          +------------------------------------+
| user_id: UUID                      |
| action: VARCHAR(128)               |
| resource_type: VARCHAR(64)         |
| resource_id: VARCHAR(128)          |
| payload_before: JSONB              |
| payload_after: JSONB               |
| created_at: TIMESTAMPTZ            |
+------------------------------------+
```

---

## 2. Table Specifications & Enums

### 2.1 Enums
```sql
CREATE TYPE run_status_enum AS ENUM (
    'queued',
    'running',
    'cancelling',
    'completed',
    'failed',
    'cancelled'
);

CREATE TYPE step_status_enum AS ENUM (
    'pending',
    'running',
    'completed',
    'failed',
    'skipped'
);

CREATE TYPE worker_status_enum AS ENUM (
    'starting',
    'standby',
    'busy',
    'stopping',
    'offline',
    'error'
);
```

### 2.2 Invariant Constraints & Indexes

#### Single Active Run per Distributor (Crucial Business Invariant)
```sql
CREATE UNIQUE INDEX idx_unique_active_distributor_run 
ON automation_runs (distributor_id) 
WHERE status IN ('queued', 'running', 'cancelling');
```

#### Unique Multiplier per Distributor and SKU
```sql
CREATE UNIQUE INDEX idx_unique_distributor_sku_multiplier 
ON distributor_sku_multipliers (distributor_id, sku);
```

#### Fast Lookups for Heartbeat Monitoring
```sql
CREATE INDEX idx_worker_last_heartbeat 
ON worker_heartbeats (last_heartbeat_at, status);
```

#### Fast Run Steps & Logs Retrieval
```sql
CREATE INDEX idx_run_steps_run_id ON run_steps (run_id, started_at);
CREATE INDEX idx_run_logs_run_id ON run_logs (run_id, created_at);
CREATE INDEX idx_automation_runs_status ON automation_runs (status, created_at DESC);
```

---

## 3. Database Migrations & Versioning Strategy

- Migrations are managed via SQL migration scripts in `packages/database/migrations/`.
- Schema changes must be backward-compatible and applied through automated CI/CD deployment hooks.
- Row-Level Security (RLS) policies are active on all tables with full access granted to service-role backend connections and read policies enforced for Supabase Auth JWT claims.
