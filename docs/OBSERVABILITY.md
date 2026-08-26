# NP-Next Observability, Logging & Alerting

---

## 1. Structured Logging Standards

All services (FastAPI API, ARQ Workers, Automation Engine) emit structured JSON logs formatted for aggregation systems (e.g., Datadog, Grafana Loki, CloudWatch).

### 1.1 JSON Log Schema
```json
{
  "timestamp": "2026-08-25T10:15:30.123Z",
  "level": "INFO",
  "service": "np-next-worker",
  "worker_id": "99f345a1-77a8-48b2-b1e0-32df9e239a01",
  "run_id": "a5405c93-9c87-43b9-a681-3c66299b9cf9",
  "distributor_code": "JKT-01",
  "step": "SUBMIT_ADJUSTMENT",
  "message": "Adjustment batch submitted successfully. 42 rows processed.",
  "duration_ms": 1420
}
```

### 1.2 Strict Redaction Policy
Log sanitizers automatically filter out:
- Distributor passwords and encrypted byte payloads.
- Bearer auth tokens and Supabase session secrets.
- Full un-truncated customer or proprietary transaction payloads.

---

## 2. Key Metrics & Telemetry

### 2.1 Worker & Automation Metrics
- `np_worker_heartbeat_status{worker_id, status}`: Gauge tracking worker vitality.
- `np_worker_active_jobs_count{worker_id}`: Number of in-flight automation jobs.
- `np_run_duration_seconds{workflow_type, status}`: Histogram of run execution duration.
- `np_run_step_duration_seconds{step_name}`: Time spent per automated step (e.g. Login, Grid Input, Teardown).
- `np_run_total_variance_count{distributor_id}`: Number of mismatch rows resolved per run.

### 2.2 API & Ingestion Metrics
- `np_api_http_requests_total{method, endpoint, status}`: Counter for API throughput and error rates.
- `np_api_file_upload_duration_seconds`: Histogram of Excel upload and parsing latency.
- `np_concurrency_conflict_total{distributor_id}`: Count of rejected 409 Conflict runs.

---

## 3. Realtime SSE Metrics Streaming

In addition to central log aggregators, live execution events are streamed directly to frontend clients via Server-Sent Events (SSE).

```
API (Pub/Sub Listener) <--- Redis Pub/Sub / DB Triggers <--- Worker Emits Progress
        |
        v (SSE HTTP Stream)
Next.js Frontend (Live Step Indicator & Logs Drawer)
```

---

## 4. Alerting Thresholds & Rules

| Alert Name | Severity | Condition | Action |
|---|---|---|---|
| `StaleWorkerDetected` | Critical | Worker heartbeat $> 180\text{s}$ while in `busy` status | Trigger stale reaper, notify on-call engineer |
| `HighJobFailureRate` | High | $\ge 25\%$ of jobs failing in rolling 15m window | Inspect upstream Newspage availability & selector changes |
| `DistributorLockBlocked` | Medium | Single distributor locked $> 90\text{m}$ | Check for stalled browser session |
| `RedisQueueBacklog` | Medium | Queue depth $> 50$ pending tasks | Scale up additional ARQ worker instances |
