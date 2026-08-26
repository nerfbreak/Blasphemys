"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
import Link from "next/link";
import { AppLayout } from "@/components/layout/app-layout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { MetricCard } from "@/components/ui/metric-card";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { DataTableToolbar } from "@/components/ui/data-table-toolbar";
import { DataTableFacetedFilter, type DataTableFacetedFilterOption } from "@/components/ui/data-table-faceted-filter";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import { CopyButton } from "@/components/ui/copy-button";
import { useAuth } from "@/lib/auth-context";
import { api, ApiError } from "@/lib/api-client";
import { cn } from "@/lib/utils";
import {
  Store,
  Plus,
  RefreshCw,
  ExternalLink,
  Edit2,
  Lock,
  Warehouse,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Play,
  Layers,
  Activity,
  SlidersHorizontal,
  MoreHorizontal,
  Power,
  Shield,
} from "lucide-react";

export interface DistributorDetail {
  id: string;
  code: string;
  name: string;
  username: string;
  warehouse: string;
  is_active: boolean;
  parser_override?: Record<string, unknown> | null;
  status: "idle" | "running" | "cancelling" | "error";
  active_run_id?: string | null;
  created_at: string;
  updated_at: string;
}

const INITIAL_DISTRIBUTORS: DistributorDetail[] = [
  {
    id: "dist_1",
    code: "BDG01",
    name: "Bandung Utama Distribusi",
    username: "user_bdg01",
    warehouse: "GD_BDG_01",
    is_active: true,
    parser_override: { sku_column_index: 20, qty_column_name: "StokAkhir" },
    status: "running",
    active_run_id: "run_88921",
    created_at: "2026-01-10T08:00:00Z",
    updated_at: "2026-08-20T12:00:00Z",
  },
  {
    id: "dist_2",
    code: "JKT02",
    name: "Jakarta Megah Niaga",
    username: "user_jkt02",
    warehouse: "GD_JKT_02",
    is_active: true,
    parser_override: null,
    status: "idle",
    active_run_id: null,
    created_at: "2026-01-12T09:30:00Z",
    updated_at: "2026-08-22T14:15:00Z",
  },
  {
    id: "dist_3",
    code: "SBY01",
    name: "Surabaya Surya Mandiri",
    username: "user_sby01",
    warehouse: "GD_SBY_CENTRAL",
    is_active: true,
    parser_override: { sku_column_index: 20, qty_column_fallback_index: 71 },
    status: "idle",
    active_run_id: null,
    created_at: "2026-01-15T11:00:00Z",
    updated_at: "2026-08-24T16:45:00Z",
  },
  {
    id: "dist_4",
    code: "MDN01",
    name: "Medan Prima Niaga",
    username: "user_mdn01",
    warehouse: "GD_MDN_01",
    is_active: false,
    parser_override: null,
    status: "idle",
    active_run_id: null,
    created_at: "2026-02-01T10:00:00Z",
    updated_at: "2026-08-15T09:10:00Z",
  },
  {
    id: "dist_5",
    code: "SMG01",
    name: "Semarang Distribusi Raya",
    username: "user_smg01",
    warehouse: "GD_SMG_01",
    is_active: true,
    parser_override: { sku_column_index: 20, active_column_index: 15 },
    status: "idle",
    active_run_id: null,
    created_at: "2026-02-10T11:30:00Z",
    updated_at: "2026-08-25T10:00:00Z",
  },
  {
    id: "dist_6",
    code: "MKS01",
    name: "Makassar Niaga Utama",
    username: "user_mks01",
    warehouse: "GD_MKS_01",
    is_active: true,
    parser_override: null,
    status: "cancelling",
    active_run_id: "run_88924",
    created_at: "2026-02-14T14:20:00Z",
    updated_at: "2026-08-25T15:40:00Z",
  },
];

export default function DistributorsPage() {
  const { user } = useAuth();
  const isSuperuser = user?.role === "SUPERUSER";

  const [distributors, setDistributors] = useState<DistributorDetail[]>(INITIAL_DISTRIBUTORS);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedActiveStatuses, setSelectedActiveStatuses] = useState<Set<string>>(new Set());
  const [selectedMutexStatuses, setSelectedMutexStatuses] = useState<Set<string>>(new Set());
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadDistributors = useCallback(async () => {
    setIsLoading(true);
    setErrorMsg(null);
    try {
      const data = await api.get<DistributorDetail[]>("/distributors");
      if (data && Array.isArray(data) && data.length > 0) {
        setDistributors(data);
      }
    } catch {
      // Fall back to current state
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDistributors();
  }, [loadDistributors]);

  const metrics = useMemo(() => {
    const total = distributors.length;
    const active = distributors.filter((d) => d.is_active).length;
    const busy = distributors.filter((d) => d.status === "running" || d.status === "cancelling").length;
    const disabledOffline = total - active;
    const customParsers = distributors.filter(
      (d) => d.parser_override && Object.keys(d.parser_override).length > 0
    ).length;
    return { total, active, busy, disabledOffline, customParsers };
  }, [distributors]);

  const activeFilterOptions: DataTableFacetedFilterOption[] = useMemo(() => [
    {
      label: "Active",
      value: "active",
      icon: CheckCircle2,
      count: metrics.active,
    },
    {
      label: "Inactive",
      value: "inactive",
      icon: XCircle,
      count: metrics.disabledOffline,
    },
  ], [metrics.active, metrics.disabledOffline]);

  const mutexFilterOptions: DataTableFacetedFilterOption[] = useMemo(() => [
    {
      label: "Available (Idle)",
      value: "available",
      icon: CheckCircle2,
      count: metrics.total - metrics.busy,
    },
    {
      label: "Running / Locked",
      value: "locked",
      icon: Activity,
      count: metrics.busy,
    },
  ], [metrics.total, metrics.busy]);

  const filteredDistributors = useMemo(() => {
    return distributors.filter((d) => {
      const term = searchTerm.toLowerCase();
      const matchesSearch =
        d.name.toLowerCase().includes(term) ||
        d.code.toLowerCase().includes(term) ||
        d.warehouse.toLowerCase().includes(term) ||
        d.username.toLowerCase().includes(term);

      if (!matchesSearch) return false;

      if (selectedActiveStatuses.size > 0) {
        const isDActive = d.is_active ? "active" : "inactive";
        if (!selectedActiveStatuses.has(isDActive)) {
          return false;
        }
      }

      if (selectedMutexStatuses.size > 0) {
        const isBusy = d.status === "running" || d.status === "cancelling";
        const lockState = isBusy ? "locked" : "available";
        if (!selectedMutexStatuses.has(lockState)) {
          return false;
        }
      }

      return true;
    });
  }, [distributors, searchTerm, selectedActiveStatuses, selectedMutexStatuses]);

  const isFiltered = searchTerm.length > 0 || selectedActiveStatuses.size > 0 || selectedMutexStatuses.size > 0;

  const handleResetFilters = () => {
    setSearchTerm("");
    setSelectedActiveStatuses(new Set());
    setSelectedMutexStatuses(new Set());
  };

  const handleToggleActive = async (dist: DistributorDetail) => {
    if (!isSuperuser) return;
    const newStatus = !dist.is_active;
    try {
      await api.patch(`/distributors/${dist.id}`, { is_active: newStatus });
      setDistributors((prev) =>
        prev.map((item) => (item.id === dist.id ? { ...item, is_active: newStatus } : item))
      );
    } catch (err: unknown) {
      if (err instanceof ApiError) {
        setErrorMsg(err.message);
      } else {
        // Optimistic update fallback for prototype mode
        setDistributors((prev) =>
          prev.map((item) => (item.id === dist.id ? { ...item, is_active: newStatus } : item))
        );
      }
    }
  };

  const [visibleColumns, setVisibleColumns] = useState<Record<string, boolean>>({
    code: true,
    name: true,
    warehouse: true,
    parser: true,
    mutex: true,
    status: true,
    actions: true,
  });

  const tableColumns = useMemo(() => [
    {
      id: "code",
      label: "Code",
      isVisible: visibleColumns.code ?? true,
      toggleVisibility: (v?: boolean) => setVisibleColumns((prev) => ({ ...prev, code: v ?? !prev.code })),
    },
    {
      id: "name",
      label: "Distributor Name",
      isVisible: visibleColumns.name ?? true,
      toggleVisibility: (v?: boolean) => setVisibleColumns((prev) => ({ ...prev, name: v ?? !prev.name })),
    },
    {
      id: "warehouse",
      label: "Warehouse",
      isVisible: visibleColumns.warehouse ?? true,
      toggleVisibility: (v?: boolean) => setVisibleColumns((prev) => ({ ...prev, warehouse: v ?? !prev.warehouse })),
    },
    {
      id: "parser",
      label: "Parser Profile",
      isVisible: visibleColumns.parser ?? true,
      toggleVisibility: (v?: boolean) => setVisibleColumns((prev) => ({ ...prev, parser: v ?? !prev.parser })),
    },
    {
      id: "mutex",
      label: "Concurrency Mutex",
      isVisible: visibleColumns.mutex ?? true,
      toggleVisibility: (v?: boolean) => setVisibleColumns((prev) => ({ ...prev, mutex: v ?? !prev.mutex })),
    },
    {
      id: "status",
      label: "Status",
      isVisible: visibleColumns.status ?? true,
      toggleVisibility: (v?: boolean) => setVisibleColumns((prev) => ({ ...prev, status: v ?? !prev.status })),
    },
    {
      id: "actions",
      label: "Actions",
      isVisible: visibleColumns.actions ?? true,
      toggleVisibility: (v?: boolean) => setVisibleColumns((prev) => ({ ...prev, actions: v ?? !prev.actions })),
    },
  ], [visibleColumns]);

  return (
    <AppLayout>
      <TooltipProvider>
        <div className="space-y-6">
          {/* Page Header */}
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between border-b border-border/80 pb-4">
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl font-bold tracking-tight text-foreground font-mono flex items-center gap-2">
                  <Store className="size-5 text-primary" />
                  Distributors Fleet
                </h1>
                <Badge variant="outline" className="font-mono text-xs">
                  {distributors.length} Fleet Nodes
                </Badge>
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                Centralized operational registry for 95+ distributor portals, warehouse routing, parser profiles, and DB concurrency locks.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={loadDistributors}
                disabled={isLoading}
                className="h-8 text-xs font-mono gap-1.5 shadow-xs cursor-pointer"
              >
                <RefreshCw className={cn("size-3.5", isLoading && "animate-spin")} />
                Refresh
              </Button>
              {isSuperuser && (
                <Button
                  size="sm"
                  render={<Link href="/distributors/new" />}
                  className="h-8 text-xs font-mono gap-1.5 shadow-xs cursor-pointer"
                >
                  <Plus className="size-3.5" />
                  New Distributor
                </Button>
              )}
            </div>
          </div>

          {errorMsg && (
            <div className="rounded-md border border-destructive/50 bg-destructive/10 p-3 text-xs text-destructive flex items-center gap-2">
              <AlertCircle className="size-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Quick Metric Row */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <MetricCard
              title="Total Distributors"
              value={metrics.total}
              description="Full multi-tenant fleet size"
              icon={Store}
              variant="default"
            />
            <MetricCard
              title="Active Nodes"
              value={metrics.active}
              subValue={`${Math.round((metrics.active / (metrics.total || 1)) * 100)}%`}
              description="Enabled for automation runs"
              icon={CheckCircle2}
              variant="success"
            />
            <MetricCard
              title="Locked Mutex"
              value={metrics.busy}
              description={metrics.busy > 0 ? "Executing long-running runs" : "All fleet nodes available"}
              icon={Activity}
              variant={metrics.busy > 0 ? "warning" : "default"}
            />
            <MetricCard
              title="Disabled / Offline"
              value={metrics.disabledOffline}
              description="Temporarily disabled or paused"
              icon={XCircle}
              variant={metrics.disabledOffline > 0 ? "destructive" : "default"}
            />
          </div>

          {/* DataTable Toolbar with Search and Faceted Filters */}
          <Card className="glass-panel border-border/80 p-3.5">
            <DataTableToolbar
              searchValue={searchTerm}
              onSearchChange={setSearchTerm}
              searchPlaceholder="Filter code, name, warehouse, user..."
              isFiltered={isFiltered}
              onReset={handleResetFilters}
              columns={tableColumns}
            >
              <DataTableFacetedFilter
                title="Active Status"
                options={activeFilterOptions}
                selectedValues={selectedActiveStatuses}
                onSelect={setSelectedActiveStatuses}
              />
              <DataTableFacetedFilter
                title="Concurrency Mutex"
                options={mutexFilterOptions}
                selectedValues={selectedMutexStatuses}
                onSelect={setSelectedMutexStatuses}
              />
            </DataTableToolbar>
          </Card>

          {/* Modern shadcn-admin Fleet Registry Table */}
          <Card className="glass-panel border-border/80">
            <CardHeader className="py-3 px-4 border-b border-border/80 flex flex-row items-center justify-between">
              <div>
                <CardTitle className="text-sm font-semibold font-mono flex items-center gap-2">
                  <Store className="size-4 text-primary" />
                  Distributor Fleet Registry
                </CardTitle>
                <CardDescription className="text-xs">
                  Strict PostgreSQL invariant: at most 1 active run per distributor.
                </CardDescription>
              </div>
              <Badge variant="outline" className="font-mono text-xs">
                {filteredDistributors.length} of {distributors.length} shown
              </Badge>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/40 border-b border-border/70">
                    {visibleColumns.code && <TableHead className="font-mono text-[11px] font-bold w-[90px]">Code</TableHead>}
                    {visibleColumns.name && <TableHead className="font-mono text-[11px] font-bold min-w-[220px]">Distributor Name</TableHead>}
                    {visibleColumns.warehouse && <TableHead className="font-mono text-[11px] font-bold min-w-[140px]">Warehouse</TableHead>}
                    {visibleColumns.parser && <TableHead className="font-mono text-[11px] font-bold min-w-[160px]">Parser Profile</TableHead>}
                    {visibleColumns.mutex && <TableHead className="font-mono text-[11px] font-bold min-w-[170px]">Concurrency Mutex</TableHead>}
                    {visibleColumns.status && <TableHead className="font-mono text-[11px] font-bold text-center w-[90px]">Status</TableHead>}
                    {visibleColumns.actions && <TableHead className="text-right font-mono text-[11px] font-bold w-[120px]">Actions</TableHead>}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredDistributors.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={7} className="text-center py-12 text-muted-foreground font-mono text-xs">
                        No distributors matching current search and faceted filters.
                      </TableCell>
                    </TableRow>
                  ) : (
                    filteredDistributors.map((d) => {
                      const isBusy = d.status === "running" || d.status === "cancelling";
                      const hasCustomParser = d.parser_override && Object.keys(d.parser_override).length > 0;

                      return (
                        <TableRow key={d.id} className="hover:bg-muted/30 border-b border-border/40 transition-colors">
                          {/* Code */}
                          {visibleColumns.code && (
                            <TableCell className="py-2.5 font-mono text-xs font-bold text-primary">
                              <div className="flex items-center gap-1">
                                <Link
                                  href={`/distributors/${d.id}`}
                                  className="hover:underline focus:outline-none focus:ring-1 focus:ring-ring rounded-xs"
                                >
                                  {d.code}
                                </Link>
                                <CopyButton text={d.code} iconOnly tooltipText="Copy Code" className="size-3.5" />
                              </div>
                            </TableCell>
                          )}

                          {/* Name & Credentials Info with AES indicator */}
                          {visibleColumns.name && (
                            <TableCell className="py-2.5">
                              <div className="font-medium text-xs text-foreground">{d.name}</div>
                              <div className="flex items-center gap-2 mt-0.5 text-[11px] text-muted-foreground font-mono">
                                <span>User: {d.username}</span>
                                <span className="text-border">•</span>
                                <span className="inline-flex items-center gap-1 rounded-sm bg-emerald-500/10 px-1.5 py-0.2 text-[10px] font-mono text-emerald-400 border border-emerald-500/20">
                                  <Lock className="size-2.5" />
                                  AES-256
                                </span>
                              </div>
                            </TableCell>
                          )}

                          {/* Assigned Warehouse */}
                          {visibleColumns.warehouse && (
                            <TableCell className="py-2.5">
                              <div className="flex items-center gap-1.5 text-xs font-mono">
                                <Warehouse className="size-3.5 text-muted-foreground shrink-0" />
                                <span className="font-semibold text-foreground">{d.warehouse}</span>
                              </div>
                            </TableCell>
                          )}

                          {/* Parser Profile with Tooltip */}
                          {visibleColumns.parser && (
                            <TableCell className="py-2.5">
                              {hasCustomParser ? (
                                <Tooltip>
                                  <TooltipTrigger render={<span className="inline-flex cursor-help" />}>
                                    <Badge variant="secondary" className="font-mono text-[10px] gap-1">
                                      <SlidersHorizontal className="size-3 text-purple-400" />
                                      Custom ({Object.keys(d.parser_override || {}).length} fields)
                                    </Badge>
                                  </TooltipTrigger>
                                  <TooltipContent side="top" className="font-mono text-[10px] max-w-xs">
                                    <div className="font-semibold mb-1 border-b border-border/60 pb-0.5">Parser Override:</div>
                                    <pre className="text-[10px] whitespace-pre-wrap">
                                      {JSON.stringify(d.parser_override, null, 2)}
                                    </pre>
                                  </TooltipContent>
                                </Tooltip>
                              ) : (
                                <Tooltip>
                                  <TooltipTrigger render={<span className="inline-flex cursor-help" />}>
                                    <div className="flex items-center gap-1 text-[11px] text-muted-foreground font-mono">
                                      <Layers className="size-3 text-muted-foreground/70" />
                                      <span>Global (SKU 20 / StokAkhir)</span>
                                    </div>
                                  </TooltipTrigger>
                                  <TooltipContent side="top" className="font-mono text-[10px]">
                                    Standard schema: Column 20 (SKU), StokAkhir/Col 71 (Qty)
                                  </TooltipContent>
                                </Tooltip>
                              )}
                            </TableCell>
                          )}

                          {/* Single-run lock badge / Concurrency Mutex */}
                          {visibleColumns.mutex && (
                            <TableCell className="py-2.5">
                              {d.status === "running" ? (
                                <div className="flex items-center gap-1.5">
                                  <Badge variant="warning-subtle" isLoading size="sm" className="font-mono text-[10px]">
                                    LOCKED
                                  </Badge>
                                  {d.active_run_id && (
                                    <Link
                                      href={`/runs/${d.active_run_id}`}
                                      className="font-mono text-[10px] text-cyan-400 hover:underline"
                                    >
                                      {d.active_run_id.slice(0, 9)}
                                    </Link>
                                  )}
                                </div>
                              ) : d.status === "cancelling" ? (
                                <div className="flex items-center gap-1.5">
                                  <Badge variant="destructive" isLoading size="sm" className="font-mono text-[10px]">
                                    CANCELLING
                                  </Badge>
                                </div>
                              ) : (
                                <span className="inline-flex items-center gap-1.5 rounded-sm bg-emerald-500/10 px-2 py-0.5 text-[10px] font-mono font-semibold text-emerald-400 border border-emerald-500/20">
                                  <span className="size-1.5 rounded-full bg-emerald-400" />
                                  AVAILABLE
                                </span>
                              )}
                            </TableCell>
                          )}

                          {/* Active / Inactive Status */}
                          {visibleColumns.status && (
                            <TableCell className="text-center py-2.5">
                              <Tooltip>
                                <TooltipTrigger
                                  render={
                                    <button
                                      type="button"
                                      onClick={() => handleToggleActive(d)}
                                      disabled={!isSuperuser || isBusy}
                                      aria-label={`Toggle active state for ${d.name}`}
                                      className={`inline-flex items-center justify-center rounded p-1 transition-colors ${
                                        !isSuperuser || isBusy
                                          ? "cursor-not-allowed opacity-60"
                                          : "hover:bg-muted cursor-pointer"
                                      }`}
                                    />
                                  }
                                >
                                  {d.is_active ? (
                                    <span className="inline-flex items-center gap-1 font-mono text-[11px] text-emerald-400">
                                      <CheckCircle2 className="size-3.5 text-emerald-400" />
                                      Active
                                    </span>
                                  ) : (
                                    <span className="inline-flex items-center gap-1 font-mono text-[11px] text-muted-foreground">
                                      <XCircle className="size-3.5 text-muted-foreground" />
                                      Disabled
                                    </span>
                                  )}
                                </TooltipTrigger>
                                <TooltipContent side="top">
                                  {!isSuperuser
                                    ? "SUPERUSER permission required to toggle"
                                    : isBusy
                                    ? "Cannot toggle while run is active"
                                    : d.is_active
                                    ? "Click to deactivate distributor"
                                    : "Click to activate distributor"}
                                </TooltipContent>
                              </Tooltip>
                            </TableCell>
                          )}

                          {/* Actions Menu */}
                          {visibleColumns.actions && (
                            <TableCell className="text-right py-2.5">
                              <div className="flex items-center justify-end gap-1">
                                {/* Quick Launch Action if Active & Idle */}
                                {d.is_active && !isBusy && (
                                  <Tooltip>
                                    <TooltipTrigger
                                      render={
                                        <Button
                                          variant="outline"
                                          size="xs"
                                          render={
                                            <Link
                                              href={`/inventory-adjustment?distributor=${d.id}`}
                                            />
                                          }
                                          className="h-6 px-2 font-mono text-[11px] text-primary hover:text-primary cursor-pointer"
                                        >
                                          <Play className="size-2.5 mr-1 fill-primary/20" />
                                          Run
                                        </Button>
                                      }
                                    />
                                    <TooltipContent side="top">
                                      Launch Inventory Adjustment for {d.code}
                                    </TooltipContent>
                                  </Tooltip>
                                )}

                                <DropdownMenu>
                                  <DropdownMenuTrigger
                                    render={
                                      <Button
                                        variant="ghost"
                                        size="xs"
                                        className="size-6 p-0 font-mono text-xs cursor-pointer"
                                        aria-label={`Actions for ${d.name}`}
                                      />
                                    }
                                  >
                                    <MoreHorizontal className="size-3.5" />
                                  </DropdownMenuTrigger>
                                  <DropdownMenuContent align="end" className="w-48 font-mono text-xs">
                                    <DropdownMenuLabel className="text-[10px] uppercase tracking-wider text-muted-foreground">
                                      {d.code} Options
                                    </DropdownMenuLabel>
                                    <DropdownMenuSeparator />
                                    <DropdownMenuItem render={<Link href={`/distributors/${d.id}`} className="flex items-center gap-2" />}>
                                      <ExternalLink className="size-3.5 text-muted-foreground" />
                                      View 360 Overview
                                    </DropdownMenuItem>
                                    {isSuperuser && (
                                      <DropdownMenuItem render={<Link href={`/distributors/${d.id}/edit`} className="flex items-center gap-2" />}>
                                        <Edit2 className="size-3.5 text-muted-foreground" />
                                        Edit Configuration
                                      </DropdownMenuItem>
                                    )}
                                    {d.is_active && !isBusy && (
                                      <DropdownMenuItem render={<Link href={`/inventory-adjustment?distributor=${d.id}`} className="flex items-center gap-2" />}>
                                        <Play className="size-3.5 text-primary" />
                                        Launch Run
                                      </DropdownMenuItem>
                                    )}
                                    {isSuperuser && (
                                      <>
                                        <DropdownMenuSeparator />
                                        <DropdownMenuItem
                                          onClick={() => handleToggleActive(d)}
                                          disabled={isBusy}
                                          className={cn(
                                            "flex items-center gap-2",
                                            d.is_active ? "text-rose-400 focus:text-rose-400" : "text-emerald-400 focus:text-emerald-400"
                                          )}
                                        >
                                          <Power className="size-3.5" />
                                          {d.is_active ? "Deactivate Node" : "Activate Node"}
                                        </DropdownMenuItem>
                                      </>
                                    )}
                                  </DropdownMenuContent>
                                </DropdownMenu>
                              </div>
                            </TableCell>
                          )}
                        </TableRow>
                      );
                    })
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </div>
      </TooltipProvider>
    </AppLayout>
  );
}

