# NP-Next Operations Runbook & Incident Management

Operational procedures, routine maintenance steps, and incident remediation guides for NP-Next.

---

## 1. Routine Maintenance

### 1.1 Worker Fleet Health Check
Superusers can inspect worker statuses via the dashboard or query PostgreSQL directly:
```sql
SELECT worker_id, hostname, status, current_job_id, last_heartbeat_at,
       NOW() - last_heartbeat_at AS age
FROM worker_heartbeats
ORDER BY last_heartbeat_at DESC;
```
- Normal: `age < 20s`, status is `standby` or `busy`.
- Attention Needed: `age > 60s`.

### 1.2 Redis Queue Depth Inspection
Check pending and in-flight ARQ tasks:
```bash
redis-cli -u $REDIS_URL
> LLEN arq:queue
> HGETALL arq:in-progress
```

---

## 2. Incident Triage & Troubleshooting

### 2.1 Incident: Distributor Stuck in "Busy / Locked" State
**Symptom:** User receives `409 Conflict (DISTRIBUTOR_BUSY)` when trying to run an automation job for a distributor that appears idle.

**Root Cause:** A previous run crashed without clean teardown or worker process terminated abruptly before releasing status.

**Resolution Steps:**
1. Check active runs for the distributor:
   ```sql
   SELECT id, status, worker_id, created_at, updated_at 
   FROM automation_runs 
   WHERE distributor_id = '<distributor_uuid>' 
     AND status IN ('queued', 'running', 'cancelling');
   ```
2. Verify if assigned worker is alive:
   ```sql
   SELECT * FROM worker_heartbeats WHERE worker_id = '<worker_uuid>';
   ```
3. If worker is dead or job is orphaned, manually cancel or fail the stranded run:
   ```sql
   UPDATE automation_runs 
   SET status = 'failed', 
       completed_at = NOW(),
       error_details = '{"reason": "MANUAL_OPERATOR_RECOVERY", "resolved_by": "SUPERUSER"}'::jsonb
   WHERE id = '<run_uuid>';
   ```
4. Confirm lock is released: The unique partial index will automatically clear once status is `failed` or `cancelled`.

---

### 2.2 Incident: Playwright Chromium Zombie Processes
**Symptom:** High CPU/Memory usage on worker nodes with idle queue.

**Resolution Steps:**
1. SSH into worker host or container.
2. List running Chromium processes:
   ```bash
   ps aux | grep chromium
   ```
3. Gracefully restart worker container / service:
   ```bash
   docker restart np-next-worker-1
   # Or via systemd:
   sudo systemctl restart np-next-worker
   ```

---

### 2.3 Incident: Newspage Upstream Network Disconnection / 502 Errors
**Symptom:** Multiple consecutive jobs failing with `NEWSPAGE_AUTH_FAILED` or `TIMEOUT_EXCEEDED`.

**Resolution Steps:**
1. Verify global Newspage login portal status from worker host:
   ```bash
   curl -I https://rb-id.np.accenture.com/RB_ID/Logon.aspx
   ```
2. If Newspage is experiencing an outage:
   - Notify Operators via platform announcement or Slack channel.
   - Pause incoming execution queues if necessary.
   - Reschedule pending runs once upstream Newspage availability is restored.
