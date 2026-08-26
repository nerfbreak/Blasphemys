# NP-Next Domain Logic & Business Rules

## 1. Domain Overview

The NP-Next domain model manages the lifecycle of Newspage automation, stock reconciliation, SKU normalization, multi-distributor rule evaluation, and execution tracking across 95+ Indonesian distributors.

---

## 2. Core Entities & Aggregates

```
+------------------------------------------------------------------------+
|                              DISTRIBUTOR                               |
| - id: UUID                                                             |
| - name: String                                                         |
| - code: String (Unique)                                                |
| - username: String                                                     |
| - encrypted_password: EncryptedBytes                                   |
| - warehouse: String                                                    |
| - is_active: Boolean                                                   |
| - parser_override: Optional[ParserConfig]                              |
+-------------------+----------------------------------------------------+
                    | 1
                    |
                    | has many
                    v *
+-------------------+--------------------+   +---------------------------+
|      DISTRIBUTOR_SKU_MULTIPLIER        |   |   SKU_LEADING_ZERO_RULE   |
| - distributor_id: UUID                 |   | - prefix: String          |
| - sku: String                          |   | - target_length: Integer  |
| - multiplier: Decimal                  |   | - is_active: Boolean      |
| (Unique: distributor_id + sku)         |   +---------------------------+
+----------------------------------------+
                    | 1
                    |
                    | has many
                    v *
+-------------------+----------------------------------------------------+
|                            AUTOMATION_RUN                              |
| - id: UUID                                                             |
| - workflow_type: WorkflowTypeEnum                                      |
| - distributor_id: UUID                                                 |
| - requested_by: UUID (User)                                            |
| - status: RunStatusEnum                                                |
| - progress_percentage: Integer (0-100)                                 |
| - current_step: String                                                 |
| - config_snapshot: JSONB                                               |
| - created_at, started_at, completed_at: Timestamp                      |
+-------------------+----------------------------------------------------+
                    | 1
                    |
                    | has many
                    v *
+-------------------+--------------------+
|               RUN_STEP                 |
| - id: UUID                             |
| - run_id: UUID                         |
| - step_name: String                    |
| - status: StepStatusEnum               |
| - started_at, completed_at: Timestamp  |
| - details: JSONB                       |
+----------------------------------------+
```

---

## 3. SKU Normalization Engine

SKU normalization is strictly data-driven via table `sku_leading_zero_rules`. No hardcoded SKU pattern rules exist in business logic.

### 3.1 Normalization Rules
1. Match raw SKU input against registered prefix patterns in `sku_leading_zero_rules`.
2. If prefix matches and input length is shorter than `target_length`, pad with leading zeros until `target_length` is reached.
3. If no rule matches, trim whitespace and return the cleaned raw string verbatim.

### 3.2 Verified Examples
- Input: `135428` -> Normalized: `0135428` (Prefix match -> 7 digits)
- Input: `137118` -> Normalized: `0137118`
- Input: `22583`  -> Normalized: `022583`  (Prefix match -> 6 digits)
- Input: `373112` -> Normalized: `0373112`

### 3.3 Excluded SKUs Policy
`EXCLUDE_PREFIX` is completely forbidden and does not exist in NP-Next.
- Legacy SKUs like `8021803` and `8021804` are **normal standard SKUs**.
- They participate in comparison, multiplier transformations, and adjustment runs like any standard item.

---

## 4. Multiplier Transformation Engine

Multipliers handle packaging and conversion unit differences between local distributor systems and central Newspage records.

### 4.1 Persistence & Model
- Multipliers are scoped strictly per distributor and SKU in `distributor_sku_multipliers`.
- Uniqueness constraint: `(distributor_id, sku)`.

### 4.2 Application Timing & Formula
Multipliers are applied **BEFORE** aggregation and comparison:

$$\text{Normalized Distributor Qty} = \text{Raw File Qty} \times \text{Distributor SKU Multiplier}$$

- If no multiplier row exists for `(distributor_id, sku)`, default multiplier is `1.0`.
- All calculations preserve decimal precision before rounding to Newspage adjustment units.

---

## 5. Stock Reconciliation & Variance Formula

### 5.1 The Locked Variance Formula
$$\text{Selisih} = \text{Distributor Stock} - \text{Newspage Stock}$$

### 5.2 Truth Table & Behavior
| Distributor Stock | Newspage Stock | Selisih (Difference) | Status | Adjustment Action |
|---|---|---|---|---|
| 80 | 100 | -20 | Mismatch | Negative Adjustment (-20) |
| 120 | 100 | +20 | Mismatch | Positive Adjustment (+20) |
| 100 | 100 | 0 | Match | None (Skipped) |
| 50 | 0 | +50 | Mismatch | Positive Adjustment (+50) |
| 0 | 30 | -30 | Mismatch | Negative Adjustment (-30) |

### 5.3 Execution Filter
- Only rows with `status == 'Mismatch'` ($\text{Selisih} \neq 0$) are included in Playwright automation execution batches.
- Match rows are stored in run artifacts for verification audit trails only.

---

## 6. INVT_MASTER Integration Contract

`INVT_MASTER` is the standard product and stock export from Newspage DMS.

### 6.1 Fixed Column Contract
| Field Name | Target Mapping | Description |
|---|---|---|
| `Product Code` | `sku` | Unique Newspage product identifier |
| `Product Description` | `description` | Standard product catalog title |
| `Product Name` | `description_fallback` | Secondary title used if description is blank |
| `Stock Available` | `quantity` | Authoritative on-hand Newspage quantity |

### 6.2 Mapping Invariant
`INVT_MASTER` schema is immutable across all distributors. Never configure or allow per-distributor column mapping overrides for `INVT_MASTER`.

---

## 7. Distributor Excel Ingestion & Column Resolution

Distributor stock exports have varying formats across regions. Column resolution follows a 3-tier precedence hierarchy:

```
+-------------------------------------------------------------+
|               1. Operator Dropdown Override                 |
|       (Explicit selection during file upload in UI)         |
+------------------------------+------------------------------+
                               | if unset
                               v
+-------------------------------------------------------------+
|             2. Distributor Profile Override                 |
|       (Saved in distributor.parser_override settings)       |
+------------------------------+------------------------------+
                               | if unset
                               v
+-------------------------------------------------------------+
|                  3. Global System Defaults                  |
|   - SKU: Column Index 20                                    |
|   - Quantity: Header 'StokAkhir' (Fallback Column Index 71) |
+-------------------------------------------------------------+
```

### 7.1 Warehouse & Active Column Detection Rules
- **Warehouse Filter:**
  - Detection: Scan headers for `Gudang`, `Warehouse`, `WhsCode`, `Loc`.
  - Matching: Match row value against `distributor.warehouse`. Blank rows match all if distributor warehouse is unset.
- **Active Flag Filter:**
  - Detection: Scan headers for `Status`, `IsActive`, `Active`, `Aktif`.
  - Accepted Active Values: `'1'`, `'Y'`, `'YES'`, `'TRUE'`, `'AKTIF'`, `'ACTIVE'`.
  - Missing Column Fallback: If no status column exists, all rows are treated as active.

---

## 8. Immutable Run Snapshots

To guarantee full operational auditability and historical reproducibility, every automation run captures a frozen `config_snapshot` at the moment execution starts:
- Active timeout settings (`navigation_timeout`, `action_timeout`, `job_timeout`)
- Applied column mappings (SKU column, quantity column, warehouse column)
- Exact multiplier table snapshot for all referenced SKUs
- Worker ID and agent metadata
