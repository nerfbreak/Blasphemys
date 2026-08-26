# NP-Next Standard Workflows

This document specifies the end-to-end operational workflows supported by NP-Next.

---

## 1. Inventory Adjustment Workflow

The Inventory Adjustment workflow reconciles physical distributor stock with Newspage DMS inventory and automates batch stock adjustments for mismatched SKUs.

### 1.1 Complete Flow Diagram

```
[Operator]                [FastAPI API]             [PostgreSQL/DB]           [ARQ + Worker]            [Playwright Engine]       [Newspage DMS]
    |                            |                         |                         |                           |                     |
    | 1. Select Distributor      |                         |                         |                           |                     |
    | 2. Upload Stock Excel      |                         |                         |                           |                     |
    | -------------------------> |                         |                         |                           |                     |
    |                            | 3. Detect Columns       |                         |                           |                     |
    |                            | 4. Fetch Multipliers &  |                         |                           |                     |
    |                            |    Leading Zero Rules   |                         |                           |                     |
    |                            | ----------------------> |                         |                           |                     |
    |                            | <---------------------- |                         |                           |                     |
    |                            | 5. Process & Compare    |                         |                           |                     |
    | <------------------------- |                         |                         |                           |                     |
    |    (Preview & Discrepancies)                         |                         |                           |                     |
    |                            |                         |                         |                           |                     |
    | 6. Confirm & Start Run     |                         |                         |                           |                     |
    | -------------------------> |                         |                         |                           |                     |
    |                            | 7. Check Invariant Lock |                         |                           |                     |
    |                            | 8. Create Run & Snapshot|                         |                           |                     |
    |                            | ----------------------> |                         |                           |                     |
    |                            | 9. Enqueue Run ID       |                         |                           |                     |
    |                            | ------------------------------------------------> |                           |                     |
    | <------------------------- |                         |                         |                           |                     |
    |    (HTTP 202 Run Queued)   |                         |                         |                           |                     |
    |                            |                         |                         | 10. Load Run & Snapshot   |                     |
    |                            |                         | <---------------------- |                           |                     |
    |                            |                         |                         | 11. Decrypt Password      |                     |
    |                            |                         |                         | 12. Update Status: Running|                     |
    |                            |                         | ----------------------> |                           |                     |
    |                            |                         |                         | 13. Spawn Browser Context |                     |
    |                            |                         |                         | ------------------------> |                     |
    |                            |                         |                         |                           | 14. Authenticate    |
    |                            |                         |                         |                           | ------------------> |
    |                            |                         |                         |                           | 15. Navigate Menu   |
    |                            |                         |                         |                           | ------------------> |
    |                            |                         |                         |                           | 16. Input Rows      |
    |                            |                         |                         |                           | ------------------> |
    |                            |                         |                         |                           | 17. Confirm Batch   |
    |                            |                         |                         |                           | ------------------> |
    |                            |                         |                         | 18. Verify Success State  |                     |
    |                            |                         |                         | <------------------------ |                     |
    |                            |                         |                         | 19. Teardown Browser      |                     |
    |                            |                         |                         | 20. Update: Completed     |                     |
    |                            |                         | <---------------------- |                           |                     |
    | <------------------------- |                         |                         |                           |                     |
    |     (SSE: 100% Completed)  |                         |                         |                           |                     |
```

### 1.2 Step Details
1. **File Ingestion:** Operator uploads distributor `.xlsx` / `.xls` file.
2. **Dynamic Preview:** Backend parses workbook using 3-tier mapping precedence, applies multipliers and SKU leading zero rules, and renders discrepancy summary table.
3. **Run Enqueue:** Upon confirmation, API creates run with `queued` status, verifies distributor lock invariant, snapshots settings, and enqueues `run_inventory_adjustment(run_id)` in Redis.
4. **Worker Execution:**
   - Worker fetches decrypted credentials, launches isolated Chromium browser.
   - Logs into global Newspage URL: `https://rb-id.np.accenture.com/RB_ID/Logon.aspx`.
   - Navigates to Inventory Adjustment page, batches discrepancy rows into grid inputs.
   - Submits transaction, awaits confirmation dialog, and captures verification artifact.
5. **Teardown & Unlock:** Context closed, distributor unlocked, final status written to DB.

---

## 2. Sales Extraction Workflow

Automates scheduled or on-demand retrieval of sales invoices, credit notes, and order lines from Newspage for operational reporting.

### 2.1 Key Parameters
- `distributor_id`: Target distributor.
- `start_date` / `end_date`: Extraction date interval.
- `extraction_type`: `INVOICE_HEADER`, `INVOICE_DETAIL`, `SALES_SUMMARY`.

### 2.2 Execution Steps
1. Worker authenticates into Newspage DMS with target distributor credentials.
2. Navigates to Sales Report / Data Export module.
3. Fills date filters, selects output format (Excel/CSV), and triggers export generation.
4. Downloads export artifact, uploads file to private Supabase Storage bucket.
5. Emits download URL in run completion payload.

---

## 3. Promotion Comparison Workflow

Reconciles local distributor promotion discount deductions against approved Newspage central promotion matrices.

### 3.1 Key Parameters
- `distributor_id`: Target distributor.
- `claim_file`: Distributor promotion claim workbook.
- `period`: Active promotion month/year.

### 3.2 Execution Steps
1. API parses claim file (Promotion Code, Discount Applied, Claim Amount).
2. Worker logs in, exports Newspage approved promotion ledger for the period.
3. Engine performs matching on `(Promo_Code, SKU)`:
   - Matches valid claims within allowance.
   - Flags over-claims or unauthorized promotions.
4. Renders variance report and stores generated reconciliation sheet.

---

## 4. Stock Mutation Workflow

Audits internal inventory movements (transfers, damages, returns, sampling) between warehouse bins.

### 4.1 Execution Steps
1. Operator uploads local bin transfer ledger.
2. Automation worker navigates to Newspage Stock Mutation history.
3. Extracts mutation log entries for specified warehouse code.
4. Engine checks 1-to-1 match between local transfer IDs and Newspage reference numbers.
5. Unmatched mutations are flagged for manual operator review.

---

## 5. Clearance Stock Workflow

Identifies near-expiry or discontinued inventory lines and executes clearance status adjustments in Newspage.

### 5.1 Execution Steps
1. Ingest distributor clearance report with expiry date stamps.
2. Filter items meeting clearance threshold criteria (e.g., expiry $\le 90$ days).
3. Automate Newspage batch stock categorization transition (e.g., Move from `GOOD` to `NEAR_EXPIRY` bin).
4. Verify bin balance changes post-execution.

---

## 6. Initial Stock Workflow

Facilitates bulk baseline stock entry during distributor onboarding or annual inventory initialization.

### 6.1 Execution Steps
1. Operator uploads master stock balance workbook.
2. System validates SKUs against Newspage catalog master.
3. Multipliers and leading zeros applied to generate pure baseline batch.
4. Playwright worker enters initial opening balances into Newspage Opening Inventory module.
5. Captures opening balance confirmation report and archives initial state.
