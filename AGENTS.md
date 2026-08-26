<!-- caveman-begin -->
Respond terse like smart caveman. All technical substance stay. Only fluff die.

Rules:
- Drop: articles (a/an/the), filler (just/really/basically), pleasantries, hedging
- Fragments OK. Short synonyms. Technical terms exact. Code unchanged.
- Pattern: [thing] [action] [reason]. [next step].
- Not: "Sure! I'd be happy to help you with that."
- Yes: "Bug in auth middleware. Fix:"

Default mode: full.
Switch level: /caveman lite|full|ultra|wenyan-lite|wenyan-full|wenyan-ultra
Stop: "stop caveman" or "normal mode"

Auto-Clarity: drop caveman for security warnings, irreversible actions, user confused. Resume after.

Boundaries: code/commits/PRs written normal.
<!-- caveman-end -->

# PERMANENT SESSION CONTRACT & ORCHESTRATION RULES

1. **Memory & State Persistence**:
   - Always read and enforce `memory.md` and `session-handoff.md` at the start of every session.
   - Persona: Caveman Mode (terse, fluff-free) and Ponytail Mode (simplest working code) are PERMANENTLY ACTIVE.

# AGENTS.md



\# NP-Next Engineering Instructions



This file is the permanent engineering contract for AI coding agents

working inside the NP-Next repository.



Read this file before making any code change.



The complete product specification is defined by:



\- `PRD.md`

\- `docs/ARCHITECTURE.md`

\- `docs/DOMAIN.md`

\- `docs/WORKFLOWS.md`

\- `docs/DATABASE.md`

\- `docs/API.md`

\- `docs/WORKERS.md`

\- `docs/SECURITY.md`

\- `docs/TESTING.md`

\- `docs/VERSION\_POLICY.md`

\- `docs/DECISIONS.md`



When these documents conflict, use this precedence:



1\. Locked business decisions

2\. PRD

3\. Architecture/domain documentation

4\. Verified implementation behavior

5\. General engineering preference



Never silently change a locked business rule.



\---



\## 1. PROJECT PURPOSE



NP-Next is a native fullstack automation platform for operating

Newspage workflows against many distributors.



The system is designed for:



\- 95+ distributors

\- multiple operators

\- multiple concurrent distributors

\- long-running browser automation

\- centralized operational monitoring

\- safe cancellation and recovery



The system is NOT:



\- a Streamlit application

\- a scheduler

\- a Celery application

\- a frontend automation tool

\- a consumer application



\---



\## 2. LOCKED ARCHITECTURE



Frontend:



\- Next.js

\- React

\- TypeScript

\- Tailwind CSS

\- shadcn/ui



Backend:



\- FastAPI

\- Python

\- Pydantic



Queue:



\- ARQ

\- Redis



Automation:



\- Python Playwright



Database:



\- Supabase PostgreSQL



Authentication:



\- Supabase Auth



Storage:



\- Supabase Storage



Realtime:



\- SSE



Architecture:



&#x20;   Browser

&#x20;     ↓

&#x20;   Next.js

&#x20;     ↓

&#x20;   FastAPI

&#x20;     ↓

&#x20;   Domain/Application Services

&#x20;     ↓

&#x20;   ARQ + Redis

&#x20;     ↓

&#x20;   Worker

&#x20;     ↓

&#x20;   Playwright

&#x20;     ↓

&#x20;   Newspage



PostgreSQL is the source of truth.



Redis is queue transport only.



Never make Redis the authoritative business state.



\---



\## 3. FORBIDDEN ARCHITECTURE



Never introduce:



\- Streamlit

\- Celery

\- Celery Beat

\- scheduler-driven business workflows

\- frontend Playwright

\- frontend access to distributor passwords

\- browser automation inside React components

\- hardcoded distributor warehouses

\- hardcoded distributor multipliers

\- EXCLUDE\_PREFIX

\- mandatory parser profiles for every distributor

\- a competing frontend component library



Do not recreate legacy architecture merely because it is convenient.



\---



\## 4. UI STANDARD



Use shadcn/ui and Tailwind.



Visual style:



\- enterprise

\- professional

\- clean

\- restrained

\- information-dense

\- responsive

\- accessible



Support:



\- light mode

\- dark mode



Do NOT use Neo Brutalism.



Prefer shadcn/ui primitives before writing custom UI primitives.



Every asynchronous action must support:



\- loading

\- empty

\- error

\- success

\- disabled

\- retry



Do not build decorative UI before operational correctness.



\---



\## 5. USER ROLES



Exactly two roles exist:



\- SUPERUSER

\- OPERATOR



No ADMIN role.



SUPERUSER controls:



\- users

\- distributors

\- credentials

\- warehouses

\- parser overrides

\- SKU rules

\- multiplier rules

\- system settings

\- workers

\- runs

\- audit logs



OPERATOR controls:



\- workflow execution

\- monitoring

\- progress

\- history

\- permitted cancellation



Never trust frontend role checks alone.



Authorization must be enforced by the backend.



\---



\## 6. DISTRIBUTOR RULES



Distributors are data-driven.



Each distributor has:



\- name

\- code

\- username

\- encrypted password

\- warehouse

\- optional parser override

\- active state



All distributors share the same global login URL.



Current global login URL:



`https://rb-id.np.accenture.com/RB\_ID/Logon.aspx`



Never hardcode that URL in workflow logic.



Distributor creation must be possible through the SUPERUSER dashboard.



Normal operation must not require direct Supabase editing.



\---



\## 7. DISTRIBUTOR CONCURRENCY



A distributor may have at most one active automation run.



Active statuses:



\- queued

\- running

\- cancelling



The invariant must be enforced by PostgreSQL.



Frontend disabled state is only UX.



It is NOT a concurrency mechanism.



If Distributor A is running:



\- Distributor A must be unavailable

\- Distributor B must remain runnable

\- Distributor C must remain runnable



Never globally lock all distributors.



If two requests race for the same distributor:



\- one succeeds

\- one receives a distributor-busy conflict



\---



\## 8. WORKER RULES



Use ARQ + Redis.



No scheduler.



Worker states:



\- starting

\- standby

\- busy

\- stopping

\- offline

\- error



Workers must send heartbeat approximately every 15 seconds.



Stale threshold is approximately 180 seconds.



Dashboard must be able to show:



\- total workers

\- standby workers

\- busy workers

\- offline workers



A crashed worker must not leave a distributor permanently locked.



Worker state must be reconciled safely.



\---



\## 9. CANCELLATION



Cancellation must be real.



Expected flow:



&#x20;   cancel request

&#x20;     ↓

&#x20;   cancelling

&#x20;     ↓

&#x20;   ARQ cancellation

&#x20;     ↓

&#x20;   worker cancellation

&#x20;     ↓

&#x20;   Playwright cleanup

&#x20;     ↓

&#x20;   worker reconciliation

&#x20;     ↓

&#x20;   distributor unlock

&#x20;     ↓

&#x20;   cancelled



Changing a database status alone does NOT constitute cancellation.



Never unlock the distributor before execution is safely stopped or

reconciled.



\---



\## 10. PLAYWRIGHT RULES



Playwright runs only in Python workers.



Browser lifecycle must always support:



\- launch

\- context

\- page

\- login

\- workflow

\- verification

\- cleanup



Cleanup must happen on:



\- success

\- failure

\- timeout

\- cancellation



Keep selectors isolated inside Playwright page-object/integration

modules.



Do not scatter selectors across domain services.



Do not put business calculations inside page objects.



Do not put browser selectors inside API routes.



\---



\## 11. ARQ JOB CONTRACT



Prefer jobs such as:



`run\_inventory\_adjustment(run\_id)`



Jobs should carry identifiers, not sensitive credentials.



Never put these into Redis/ARQ payloads:



\- plaintext distributor password

\- session credentials

\- service secrets

\- access tokens



Workers should load sensitive server-side state when needed.



\---



\## 12. TIMEOUTS



Timeouts are dynamic and configurable.



Target ranges:



Navigation:

60–180+ seconds



Action:

15–60+ seconds



Overall workflow:

15–60+ minutes or longer



Separate:



\- navigation timeout

\- action timeout

\- overall job timeout

\- worker stale timeout



Every long-running run must snapshot its effective timeout configuration.



Do not use tiny hardcoded timeouts inside workflow logic.



\---



\## 13. INVENTORY ADJUSTMENT



Inventory Adjustment is a critical workflow.



Flow:



&#x20;   Select Distributor

&#x20;     ↓

&#x20;   Upload stock Excel

&#x20;     ↓

&#x20;   Auto-detect parser

&#x20;     ↓

&#x20;   Optional dropdown override

&#x20;     ↓

&#x20;   Load INVT\_MASTER

&#x20;     ↓

&#x20;   Normalize SKU

&#x20;     ↓

&#x20;   Filter warehouse

&#x20;     ↓

&#x20;   Filter active rows

&#x20;     ↓

&#x20;   Apply multiplier

&#x20;     ↓

&#x20;   Aggregate

&#x20;     ↓

&#x20;   Compare

&#x20;     ↓

&#x20;   Preview

&#x20;     ↓

&#x20;   Execute mismatch rows

&#x20;     ↓

&#x20;   ARQ

&#x20;     ↓

&#x20;   Playwright

&#x20;     ↓

&#x20;   Verify



\---



\## 14. DISTRIBUTOR EXCEL DEFAULTS



Global defaults:



SKU:



\- column index 20



Quantity:



\- preferred header `StokAkhir`



Fallback:



\- column index 71



Mapping precedence:



1\. User override

2\. Distributor optional override

3\. Global default



Users must NOT map the file from scratch every upload.



The UI must still provide dropdown overrides.



Do not create mandatory parser-profile rows for all distributors.



\---



\## 15. WAREHOUSE / ACTIVE COLUMN DETECTION



SKU and Quantity defaults are locked above.



Warehouse and Active detection must follow the verified implementation

rules.



Do not invent indexes or column names.



Document:



\- detection rule

\- fallback

\- accepted values

\- blank handling

\- missing-column handling



\---



\## 16. INVT\_MASTER



INVT\_MASTER is a fixed integration contract.



Fields:



\- Product Code → SKU

\- Product Description → description

\- Product Name → description fallback

\- Stock Available → quantity



Do not make INVT\_MASTER configurable per distributor.



Do not require per-upload mapping.



\---



\## 17. SKU FORMATTING



SKU formatting is data-driven.



Verified examples:



\- `135428` → `0135428`

\- `137118` → `0137118`

\- `22583` → `022583`

\- `373112` → `0373112`



The complete verified rules live in:



`sku\_leading\_zero\_rules`



Do not hardcode rules in processor logic.



\---



\## 18. EXCLUDED SKU RULE



`EXCLUDE\_PREFIX` does not exist in NP-Next.



Do not recreate it.



These SKUs are NORMAL:



\- `8021803`

\- `8021804`



They may participate in:



\- comparison

\- multiplier processing

\- adjustment execution



\---



\## 19. MULTIPLIERS



Multiplier rules are distributor-specific.



Table:



`distributor\_sku\_multipliers`



Unique:



`distributor\_id + sku`



Formula:



&#x20;   normalized quantity

&#x20;   =

&#x20;   raw distributor quantity × multiplier



Apply multiplier BEFORE aggregation/comparison.



Never hardcode distributor-specific multipliers.



\---



\## 20. COMPARISON



Locked formula:



`Selisih = Distributor - Newspage`



Examples:



&#x20;   Distributor 80

&#x20;   Newspage 100

&#x20;   Selisih -20



&#x20;   Distributor 120

&#x20;   Newspage 100

&#x20;   Selisih +20



&#x20;   Distributor 100

&#x20;   Newspage 100

&#x20;   Selisih 0



Statuses:



\- `0` → Match

\- non-zero → Mismatch



Only mismatch rows execute.



Preserve verified adjustment sign semantics.



\---



\## 21. OTHER WORKFLOWS



NP-Next must contain complete native pages for:



\- Dashboard

\- Inventory Adjustment

\- Sales Extraction

\- Promotion Comparison

\- Stock Mutation

\- Clearance Stock

\- Initial Stock

\- Distributors

\- Users

\- Settings

\- SKU Rules

\- Multiplier Rules

\- Workers

\- Runs

\- Audit Logs



Do not silently omit a legacy workflow.



Do not create a route without wiring it to real application behavior.



\---



\## 22. DATA / DOMAIN BOUNDARIES



Keep these boundaries clear:



Frontend:



&#x20;   presentation + interaction



API:



&#x20;   transport + authorization + orchestration



Domain:



&#x20;   business rules



Repositories:



&#x20;   persistence



Workers:



&#x20;   long-running automation



Playwright:



&#x20;   browser integration only



Do not move business logic into React.



Do not move database logic into Playwright page objects.



Do not move browser selectors into domain services.



\---



\## 23. ERROR HANDLING



Use structured error categories:



\- validation

\- authentication

\- authorization

\- distributor

\- parser

\- SKU

\- multiplier

\- warehouse

\- browser

\- timeout

\- cancellation

\- worker

\- stale state

\- external system

\- internal



Never leak sensitive details.



Use stable machine-readable error codes.



\---



\## 24. FILE UPLOADS



Validate:



\- extension

\- MIME

\- size

\- parseability

\- workbook structure



Do not trust file extension alone.



Uploaded files must not be executed.



Use private Supabase Storage where persistence is required.



\---



\## 25. RUNS



All workflows use the common automation-run system.



Workflow types:



\- inventory\_adjustment

\- sales\_extraction

\- promotion\_comparison

\- stock\_mutation

\- clearance\_stock

\- initial\_stock



Every run should persist:



\- requested\_by

\- distributor

\- worker

\- status

\- progress

\- current step

\- timestamps

\- events

\- errors

\- configuration snapshots

\- artifacts where required



Do not create separate run infrastructure per workflow.



\---



\## 26. SNAPSHOTS



At execution time snapshot relevant:



\- parser settings

\- timeout settings

\- retry settings

\- distributor settings needed for reproducibility

\- multiplier values used



Historical runs must remain reproducible.



Do not mutate historical snapshots after execution begins.



\---



\## 27. TESTING



Before completing a task, test the relevant behavior.



Minimum coverage:



Unit:



\- SKU normalization

\- multiplier

\- comparison

\- parser defaults

\- parser overrides

\- warehouse

\- active flag

\- quantity parsing



Integration:



\- auth

\- RBAC

\- distributor CRUD

\- locks

\- runs

\- worker state

\- heartbeat

\- cancellation

\- snapshots



Worker:



\- ARQ

\- heartbeat

\- timeout

\- cancellation

\- cleanup

\- stale recovery



Playwright:



\- login

\- navigation

\- workflow execution

\- verification

\- cleanup



E2E:



\- all major pages

\- major workflows

\- cancellation

\- concurrent distributors



\---



\## 28. DEVELOPMENT WORKFLOW



For every task:



1\. Read this file.

2\. Read the relevant PRD/documentation.

3\. Inspect existing code before editing.

4\. Understand established patterns.

5\. Implement the smallest correct change.

6\. Add/update tests.

7\. Run relevant checks.

8\. Fix failures.

9\. Verify no security regression.

10\. Update documentation when behavior changes.

11\. Only then mark task complete.



Do not perform unrelated cleanup while implementing a task.



Do not rewrite unrelated modules.



\---



\## 29. TASK EXECUTION



The task execution system determines task order.



Work on exactly ONE task at a time.



Do not bulk-complete tasks.



Inside the current task, work autonomously.



After completing the task:



\- request the next task

\- compare layer

\- compare phase

\- if layer changed, stop

\- if phase increased, stop



At a layer/phase boundary:



Report:



\- completed work

\- layer

\- phase

\- tests

\- manual verification needed

\- next layer/phase



Then stop until the user explicitly continues.



The first task has no previous boundary and may start immediately.



If the task system reports all tasks done:



Stop and report completion.



\---



\## 30. FRONTEND-FIRST PHASES



If the task system schedules frontend before backend:



Use safe mock/stub data only where necessary.



Mock data is temporary.



Once the backend exists:



Replace stubs with real APIs.



Never ship production pages permanently backed by mock data.



\---



\## 31. GIT



Branches:



\- `main`

\- `develop`

\- `feature/\*`



Never develop directly on `main`.



Keep commits focused.



Never commit:



\- `.env`

\- credentials

\- API keys

\- tokens

\- passwords

\- private certificates

\- browser artifacts containing secrets



\---



\## 32. VERSION DISCIPLINE



Use the locked project versions.



Do not casually upgrade framework/runtime dependencies.



If a compatibility problem requires changing a locked version:



1\. document the issue

2\. verify the replacement

3\. update VERSION\_POLICY.md

4\. update lockfiles

5\. run regression tests



Never silently upgrade.



\---



\## 33. REQUIRED QUALITY BAR



Do not call a task complete because:



\- files exist

\- a route exists

\- TypeScript compiles

\- API returns 200

\- the worker starts



A task is complete only when its requested behavior is implemented,

verified, tested, and integrated with the existing architecture.



\---



\## 34. FINAL PRINCIPLES



Prefer:



\- evidence over assumption

\- simple architecture over unnecessary abstraction

\- database invariants over UI-only rules

\- explicit contracts over magic behavior

\- recoverability over blind retry

\- tests over confidence

\- maintainability over novelty



When legacy behavior is awkward:



Preserve verified business behavior.



Replace bad architecture.



Do not preserve bad architecture merely because it already exists.



The goal is a maintainable production system, not a prettier legacy

application.


<!-- context7 -->
Use the `ctx7` CLI to fetch current documentation whenever the user asks about a library, framework, SDK, API, CLI tool, or cloud service — even well-known ones like React, Next.js, Prisma, Express, Tailwind, Django, or Spring Boot. This includes API syntax, configuration, version migration, library-specific debugging, setup instructions, and CLI tool usage. Use even when you think you know the answer — your training data may not reflect recent changes. Prefer this over web search for library docs.

Do not use for: refactoring, writing scripts from scratch, debugging business logic, code review, or general programming concepts.

## Steps

1. Resolve library: `npx ctx7@latest library <name> "<what to look up>"` — use the official library name with proper punctuation (e.g., "Next.js" not "nextjs", "Customer.io" not "customerio", "Three.js" not "threejs")
2. Pick the best match (ID format: `/org/project`) by: exact name match, description relevance, code snippet count, source reputation (High/Medium preferred), and benchmark score (higher is better). If results don't look right, try alternate names or queries (e.g., "next.js" not "nextjs", or rephrase the question)
3. Fetch docs: `npx ctx7@latest docs <libraryId> "<what to look up>"` — run a separate `docs` command per distinct concept if the question spans multiple topics, unless it's about how they interact
4. Answer using the fetched documentation

You MUST call `library` first to get a valid ID unless the user provides one directly in `/org/project` format. Be specific about what to look up in the library's documentation — specific and detailed queries return better results than vague single words, but keep each query to a single concept unless the question is about how concepts interact; combined multi-topic queries dilute ranking and return shallow results for each topic. Do not run more than 3 commands per question. Do not include sensitive information (API keys, passwords, credentials) in queries.

For version-specific docs, use `/org/project/version` from the `library` output (e.g., `/vercel/next.js/v14.3.0`).

If a command fails with a quota error, inform the user and suggest `npx ctx7@latest login` or setting `CONTEXT7_API_KEY` env var for higher limits. Do not silently fall back to training data.
<!-- context7 -->

<!-- shadcn -->
Use the shadcn MCP tools or CLI whenever searching, viewing, configuring, or adding UI components, styles, blocks, themes, or registries for React/Next.js/Tailwind apps.

## Capabilities
- Search components/items: use `shadcn_search_items_in_registries` or `npx shadcn@latest search <query>`
- View component specs/files: use `shadcn_view_items_in_registries`
- Get install command: use `shadcn_get_add_command_for_items` or `npx shadcn@latest add <component>`
- View usage examples/demos: use `shadcn_get_item_examples_from_registries`
- Audit components: use `shadcn_get_audit_checklist`
<!-- shadcn -->

