# NP-Next ARQ Worker Architecture & Automation Engine

NP-Next automation workers are standalone Python processes that consume asynchronous tasks via ARQ and execute Playwright browser automation against Newspage DMS.

---

## 1. Worker Lifecycle & States

```
[Starting] -> [Standby] <---> [Busy / Processing] -> [Stopping] -> [Offline]
                 |                     |
                 +-----------> [Error] <+
```

### 1.1 State Definitions
- `starting`: Worker initializing, registering ID, and validating database connection.
- `standby`: Idle, polling ARQ queue for incoming job assignments.
- `busy`: Actively executing a job (browser process spawned).
- `stopping`: Gracefully finishing active jobs or cleaning up before shutdown.
- `offline`: Worker stopped normally or missed heartbeat deadline.
- `error`: Worker encountered an unrecoverable runtime crash.

---

## 2. Heartbeat Telemetry & Stale Recovery

### 2.1 Heartbeat Invariant
Every worker spawns an asynchronous background task that emits a heartbeat every **15 seconds** to the `worker_heartbeats` table in PostgreSQL:
```python
async def heartbeat_loop(worker_id: UUID, db_session_factory):
    while True:
        await update_worker_heartbeat(worker_id, status="busy" if is_busy else "standby")
        await asyncio.sleep(15)
```

### 2.2 Stale Worker Reaper
A scheduled backend monitor inspects `worker_heartbeats`:
- **Stale Threshold:** If $\text{now}() - \text{last\_heartbeat\_at} > 180\text{s}$, worker is flagged `offline`.
- **Automatic Recovery:** Any `running` or `cancelling` job owned by the stale worker is automatically transitioned to `failed` (`error_details: {"reason": "WORKER_STALE_TIMEOUT"}`).
- **Lock Release:** Distributor lock is safely released so future runs can be executed.

---

## 3. ARQ Job Contract & Payload Guidelines

Tasks passed over Redis must remain lightweight and stateless.

### 3.1 Contract Definition
```python
async def run_inventory_adjustment(ctx: dict, run_id: str) -> None:
    """
    ARQ worker entrypoint.
    Loads execution snapshot and decrypted credentials directly from DB.
    """
    ...
```

### 3.2 Strict Security Boundary
Never pass plaintext distributor passwords, session tokens, or massive binary files in ARQ task parameters. Workers fetch required credentials and file paths from PostgreSQL and Supabase Storage at execution time.

---

## 4. Playwright Browser Lifecycle Management

Playwright operations are wrapped in strict exception and context managers to guarantee teardown.

```python
class NewspageAutomationSession:
    async def __aenter__(self):
        self.playwright = await async_playwright().start()
        self.browser = await self.playwright.chromium.launch(headless=True)
        self.context = await self.browser.new_context(
            viewport={"width": 1280, "height": 800},
            ignore_https_errors=True
        )
        self.page = await self.context.new_page()
        return self

    async def __aexit__(self, exc_type, exc_val, exc_tb):
        try:
            if self.page:
                await self.page.close()
            if self.context:
                await self.context.close()
            if self.browser:
                await self.browser.close()
        finally:
            if self.playwright:
                await self.playwright.stop()
```

### 4.1 Guaranteed Teardown Triggers
Browser cleanup is guaranteed on:
- Normal workflow completion
- Automation failure / element selector mismatch
- Action / Navigation timeout
- Cancellation request by Operator or Superuser
- Process SIGTERM / SIGINT

---

## 5. Playwright Page Object Model (POM)

All selectors and UI interactions with Newspage DMS are strictly isolated inside Page Object classes in `packages/automation/pages/`.

### 5.1 Architecture Rules
- **No Selectors in Domain Services:** Business rules must never know about DOM selectors (`#txtUsername`, `button.btn-submit`).
- **No Business Logic in Page Objects:** Page objects only perform actions (fill, click, wait, extract table text) and return raw strings/dictionaries.
- **Dynamic Selectors:** Handle ASP.NET dynamically generated IDs (`ctl00$ContentPlaceHolder1$...`) using regex or robust attribute matching (`input[name$='txtUsername']`).
