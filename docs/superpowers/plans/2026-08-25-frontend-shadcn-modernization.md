# Frontend shadcn/ui Official Blocks & Layout Modernization Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Overhaul NP-Next frontend from custom AI-generated layout to official enterprise shadcn/ui primitives, blocks, and collapsible sidebar components while preserving full business logic and backend integration.

**Architecture:** Next.js 16.3.3 App Router with Geist fonts, shadcn/ui official primitives (`sidebar`, `breadcrumb`, `separator`, `avatar`, `dropdown-menu`, `tooltip`), responsive enterprise AppLayout shell, and refined Dashboard/Workflow views.

**Tech Stack:** Next.js 16.3.3, React 19.2.8, Tailwind CSS, shadcn/ui (preset `base-lyra` / `mist`), Radix UI, Lucide icons.

## Global Constraints

- Keep backend and worker API contracts (`/api/v1/*`, SSE stream, status codes) intact.
- Backup existing theme & layout files to `frontend/src/_backup_theme/` before modification.
- Use official shadcn/ui primitives (`@/components/ui/*`).
- TypeScript strict typing with 0 compile errors (`npm run test`).
- Full light & dark mode support with accessible enterprise contrast.

---

### Task 1: Backup Current Theme & Layout

**Files:**
- Create: `frontend/src/_backup_theme/globals.css.bak`
- Create: `frontend/src/_backup_theme/app-layout.tsx.bak`
- Create: `frontend/src/_backup_theme/header.tsx.bak`
- Create: `frontend/src/_backup_theme/sidebar.tsx.bak`
- Create: `frontend/src/_backup_theme/dashboard_page.tsx.bak`

**Interfaces:**
- Produces: Backup files in `frontend/src/_backup_theme/`.

- [x] **Step 1: Copy existing theme and layout files into backup directory**
Backup current files before executing structural changes.

- [x] **Step 2: Verify backup files exist**
Confirm all 5 backup files are saved properly.

---

### Task 2: Install Official shadcn Primitives

**Files:**
- Create/Update: `frontend/src/components/ui/sidebar.tsx`
- Create/Update: `frontend/src/components/ui/breadcrumb.tsx`
- Create/Update: `frontend/src/components/ui/separator.tsx`
- Create/Update: `frontend/src/components/ui/avatar.tsx`
- Create/Update: `frontend/src/components/ui/dropdown-menu.tsx`
- Create/Update: `frontend/src/components/ui/tooltip.tsx`
- Create/Update: `frontend/src/components/ui/sheet.tsx`

**Interfaces:**
- Produces: Official shadcn primitives exportable to layout & page components.

- [x] **Step 1: Install official shadcn components**
Add official UI primitives to `frontend/src/components/ui/`.

- [x] **Step 2: Run typecheck**
Run `npm --prefix frontend run test` to verify zero TypeScript errors.

---

### Task 3: Build Official Enterprise App Shell (Layout, Sidebar, Header)

**Files:**
- Modify: `frontend/src/components/layout/sidebar.tsx`
- Modify: `frontend/src/components/layout/header.tsx`
- Modify: `frontend/src/components/layout/app-layout.tsx`

**Interfaces:**
- Consumes: `@/components/ui/sidebar`, `@/components/ui/breadcrumb`, `@/components/ui/avatar`, `@/components/ui/dropdown-menu`.
- Produces: Official `SidebarProvider` + `SidebarInset` app shell with icon-collapsible rail and dynamic breadcrumbs.

- [x] **Step 1: Rewrite sidebar using shadcn Sidebar primitives**
Implement collapsible icon sidebar (`Sidebar`, `SidebarHeader`, `SidebarContent`, `SidebarGroup`, `SidebarMenu`, `SidebarMenuItem`, `SidebarMenuButton`, `SidebarFooter`, `SidebarRail`).

- [x] **Step 2: Rewrite header with SidebarTrigger and Breadcrumb**
Implement sticky header with `SidebarTrigger`, `Separator`, dynamic path breadcrumbs, SSE live indicator, and user profile dropdown.

- [x] **Step 3: Update AppLayout container**
Wrap children with `SidebarProvider` and `SidebarInset`.

- [x] **Step 4: Verify layout typecheck**
Run `npm --prefix frontend run test`.

---

### Task 4: Modernize Dashboard with shadcn Blocks & Clean Data Presentation

**Files:**
- Modify: `frontend/src/app/dashboard/page.tsx`

**Interfaces:**
- Consumes: KPI metrics, live SSE runs stream, worker summary cards.
- Produces: Professional enterprise dashboard with KPI sparkcards, live run progress table, and worker fleet status matrix.

- [x] **Step 1: Refactor Dashboard KPI cards and Data Table**
Implement metric cards with trend indicators and status-badge live automation run table.

- [x] **Step 2: Test Dashboard build**
Run `npm --prefix frontend run build` to verify 20/20 routes compile cleanly.

---

### Task 5: End-to-End Build & Visual Verification

**Files:**
- Verify: Full frontend suite and production build.

- [x] **Step 1: Run TypeScript typecheck**
`npm --prefix frontend run test`

- [x] **Step 2: Run Turbopack production build**
`npm --prefix frontend run build`

- [x] **Step 3: Run backend test suite to guarantee zero regression**
`uv run --directory backend pytest ../tests -v`
