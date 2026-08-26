# Plan: Migrasi Total Frontend NP-Next ke Coss UI (@base-ui/react + Cal.com Design System)

> **Goal:** Merombak 100% frontend NP-Next dari legacy Radix UI / Shadcn ke official **Coss UI** berbasis `@base-ui/react`, Cal.com Design System, opaque boundaries, dan high-density enterprise telemetry cockpit.

---

### Task 1: Pasang Skill Resmi Coss UI & Setup Konfigurasi Weave
**Files:**
- Create: `.opencode/skills/coss/SKILL.md`
- Create: `.opencode/skills/coss/references/base-ui-primitives.md`
- Create: `.opencode/skills/coss/references/radix-migration-rules.md`
- Create: `.opencode/skills/coss/references/styling-tokens.md`
- Create: `.agents/skills/coss/SKILL.md`
- Update: `.opencode/`
**Acceptance:**
- Skill `coss` terdaftar dan aktif untuk semua agent UI/frontend.

- [x] **Step 1: Tulis file SKILL.md dan references di `.opencode/skills/coss/` dan `.agents/skills/coss/`**
- [x] **Step 2: Daftarkan skill `coss`**

---

### Task 2: Setup Core Theme, CSS Variables & Stacking Isolation
**Files:**
- Update: `frontend/src/app/globals.css`
- Update: `frontend/src/app/layout.tsx`
- Update: `frontend/components.json`
**Acceptance:**
- Token Cal.com aktif di `globals.css` (`--destructive-foreground`, `--info`, `--success`, `--warning`, alpha border mixing).
- `app/layout.tsx` memakai root wrapper `isolate relative flex min-h-svh flex-col` dan font variables contract `--font-sans`, `--font-mono`, `--font-heading`.

- [x] **Step 1: Update `globals.css` dengan token opaque Cal.com & layer `@theme inline`**
- [x] **Step 2: Update `layout.tsx` dengan CSS isolation wrapper & font contract**
- [x] **Step 3: Update `components.json` dengan konfigurasi Coss UI**

---

### Task 3: Migrasi 37 Primitif UI ke Base UI (@base-ui/react)
**Files:**
- Update: `frontend/src/components/ui/button.tsx`
- Update: `frontend/src/components/ui/badge.tsx`
- Update: `frontend/src/components/ui/card.tsx`
- Update: `frontend/src/components/ui/dialog.tsx`
- Update: `frontend/src/components/ui/dropdown-menu.tsx`
- Create: `frontend/src/components/ui/menu.tsx`
- Update: `frontend/src/components/ui/tabs.tsx`
- Update: `frontend/src/components/ui/select.tsx`
- Update: `frontend/src/components/ui/popover.tsx`
- Update: `frontend/src/components/ui/tooltip.tsx`
- Update: `frontend/src/components/ui/sheet.tsx`
- Update: `frontend/src/components/ui/checkbox.tsx`
- Update: `frontend/src/components/ui/toggle.tsx`
- Update: `frontend/src/components/ui/scroll-area.tsx`
- Update: `frontend/src/components/ui/progress.tsx`
- Update: `frontend/src/components/ui/separator.tsx`
- Update: `frontend/src/components/ui/avatar.tsx`
- Update: `frontend/src/components/ui/breadcrumb.tsx`
- Update: `frontend/src/components/ui/sidebar.tsx`
- Update: `frontend/src/components/ui/table.tsx`
- Update: `frontend/src/components/ui/alert.tsx`
- Update: `frontend/src/components/ui/input.tsx`
- Update: `frontend/src/components/ui/copy-button.tsx`
- Update: `frontend/src/components/ui/hold-confirm-button.tsx`
- Update: `frontend/src/components/ui/metric-card.tsx`
- Update: `frontend/src/components/ui/stateful-button.tsx`
- Update: `frontend/src/components/ui/terminal.tsx`
- Update: `frontend/src/components/ui/item.tsx`
- Update: `frontend/src/components/ui/marker.tsx`
- Update: `frontend/src/components/ui/file-input.tsx`
- Update: `frontend/src/components/ui/pagination.tsx`
- Update: `frontend/src/components/ui/calendar.tsx`
- Update: `frontend/src/components/ui/spinner.tsx`
- Update: `frontend/src/components/ui/skeleton.tsx`
- Update: `frontend/src/components/ui/sonner.tsx`
**Acceptance:**
- Semua primitif UI menggunakan `@base-ui/react` tanpa ketergantungan `@radix-ui/*`.
- Semua trigger menggunakan `render` prop.

- [x] **Step 1: Rebuild Primitif Buttons, Badges, Cards & Tables**
- [x] **Step 2: Rebuild Primitif Overlays (Dialog, Menu, Popover, Tooltip, Sheet, Select, Tabs, Checkbox, Progress)**
- [x] **Step 3: Rebuild Primitif Form Controls, Pagination, MetricCard & Feedback**

---

### Task 4: Migrasi Layout Shell & Workflow Components
**Files:**
- Update: `frontend/src/components/layout/app-layout.tsx`
- Update: `frontend/src/components/layout/header.tsx`
- Update: `frontend/src/components/layout/sidebar.tsx`
- Update: `frontend/src/components/workflows/stock-preview-table.tsx`
- Update: `frontend/src/components/workflows/run-progress-dialog.tsx`
**Acceptance:**
- Header & Sidebar menggunakan Base UI Menu & render prop.
- Workflows components menggunakan DialogPopup, DialogPanel, ProgressTrack/Indicator, dan semantic badges.

- [x] **Step 1: Refactor `app-layout.tsx`, `header.tsx`, `sidebar.tsx`**
- [x] **Step 2: Refactor `stock-preview-table.tsx` & `run-progress-dialog.tsx`**

---

### Task 5: Migrasi Seluruh 22 Halaman Route (`src/app/`)
**Files:**
- Update: `frontend/src/app/page.tsx`
- Update: `frontend/src/app/login/page.tsx`
- Update: `frontend/src/app/dashboard/page.tsx`
- Update: `frontend/src/app/inventory-adjustment/page.tsx`
- Update: `frontend/src/app/sales-extraction/page.tsx`
- Update: `frontend/src/app/promotion-comparison/page.tsx`
- Update: `frontend/src/app/stock-mutation/page.tsx`
- Update: `frontend/src/app/clearance-stock/page.tsx`
- Update: `frontend/src/app/initial-stock/page.tsx`
- Update: `frontend/src/app/distributors/page.tsx`
- Update: `frontend/src/app/distributors/new/page.tsx`
- Update: `frontend/src/app/distributors/[id]/page.tsx`
- Update: `frontend/src/app/distributors/[id]/edit/page.tsx`
- Update: `frontend/src/app/workers/page.tsx`
- Update: `frontend/src/app/workers/[id]/page.tsx`
- Update: `frontend/src/app/runs/page.tsx`
- Update: `frontend/src/app/runs/[id]/page.tsx`
- Update: `frontend/src/app/rules/sku-formatting/page.tsx`
- Update: `frontend/src/app/rules/multipliers/page.tsx`
- Update: `frontend/src/app/users/page.tsx`
- Update: `frontend/src/app/settings/page.tsx`
- Update: `frontend/src/app/audit-logs/page.tsx`
**Acceptance:**
- 100% halaman terbebas dari `asChild`, menggunakan CardFrame/CardPanel, semantic badges, items-first Select, TabsTab/Panel.

- [x] **Step 1: Migrasi halaman Cockpit Dashboard (`/dashboard`), Login & Runs (`/runs`, `/runs/[id]`)**
- [x] **Step 2: Migrasi 6 halaman Workflow Otomasi Newspage (`/inventory-adjustment`, `/sales-extraction`, `/promotion-comparison`, `/stock-mutation`, `/clearance-stock`, `/initial-stock`)**
- [x] **Step 3: Migrasi halaman Fleet Management (`/distributors/*`, `/workers/*`, `/rules/*`, `/users`, `/settings`, `/audit-logs`)**

---

### Task 6: Uninstall Deprecated Packages & Verifikasi Build Final
**Files:**
- Update: `frontend/package.json`
**Acceptance:**
- 14 paket `@radix-ui/*` dicopot.
- `npm run test` (`tsc --noEmit`) lulus 0 error.
- `npm run build` lulus 100% untuk seluruh 20+ routes.

- [x] **Step 1: Uninstall paket `@radix-ui/*` dari `frontend/package.json`**
- [x] **Step 2: Jalankan `tsc --noEmit` & perbaiki jika ada tipe mismatch**
- [x] **Step 3: Jalankan `next build` untuk verifikasi kelulusan build**
