"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
import Link from "next/link";
import { AppLayout } from "@/components/layout/app-layout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { CopyButton } from "@/components/ui/copy-button";
import { MetricCard } from "@/components/ui/metric-card";
import { DataTableToolbar } from "@/components/ui/data-table-toolbar";
import { DataTableFacetedFilter, type DataTableFacetedFilterOption } from "@/components/ui/data-table-faceted-filter";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import {
  Dialog,
  DialogPopup,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogClose,
} from "@/components/ui/dialog";
import { api, AutomationRun } from "@/lib/api-client";
import { formatDate, formatRelativeTime, formatDuration, cn } from "@/lib/utils";
import { useSSE } from "@/lib/sse-client";
import {
  History,
  RefreshCw,
  ExternalLink,
  StopCircle,
  Activity,
  Zap,
  CheckCircle2,
  AlertCircle,
  Clock,
  Radio,
  Boxes,
  FileSpreadsheet,
  TrendingUp,
  ArrowLeftRight,
  Layers,
  Sparkles,
} from "lucide-react";

const INITIAL_RUNS: AutomationRun[] = [
  {
    id: "run_88921",
    workflow_type: "inventory_adjustment",
    distributor_id: "dist_1",
    distributor_code: "BDG01",
    distributor_name: "Bandung Utama Distribusi",
    worker_id: "wrk_01",
    status: "running",
    current_step: "Applying adjustments in Newspage UI (row 42/85)",
    progress_percent: 54,
    created_at: new Date(Date.now() - 1000 * 60 * 4).toISOString(),
    started_at: new Date(Date.now() - 1000 * 60 * 3).toISOString(),
  },
  {
    id: "run_88920",
    workflow_type: "sales_extraction",
    distributor_id: "dist_2",
    distributor_code: "JKT02",
    distributor_name: "Jakarta Megah Niaga",
    worker_id: "wrk_02",
    status: "completed",
    current_step: "Execution completed and artifacts uploaded",
    progress_percent: 100,
    created_at: new Date(Date.now() - 1000 * 60 * 25).toISOString(),
    started_at: new Date(Date.now() - 1000 * 60 * 24).toISOString(),
    completed_at: new Date(Date.now() - 1000 * 60 * 18).toISOString(),
  },
  {
    id: "run_88919",
    workflow_type: "promotion_comparison",
    distributor_id: "dist_3",
    distributor_code: "SBY01",
    distributor_name: "Surabaya Surya Mandiri",
    worker_id: "wrk_03",
    status: "completed",
    current_step: "Promo variance report generated",
    progress_percent: 100,
    created_at: new Date(Date.now() - 1000 * 60 * 80).toISOString(),
    started_at: new Date(Date.now() - 1000 * 60 * 79).toISOString(),
    completed_at: new Date(Date.now() - 1000 * 60 * 74).toISOString(),
  },
  {
    id: "run_88918",
    workflow_type: "inventory_adjustment",
    distributor_id: "dist_4",
    distributor_code: "MDN01",
    distributor_name: "Medan Prima Niaga",
    worker_id: "wrk_01",
    status: "failed",
    current_step: "Authentication failed on Newspage portal",
    error_message: "NEWSPAGE_AUTH_FAILED: Invalid password hash or portal session timeout",
    progress_percent: 15,
    created_at: new Date(Date.now() - 1000 * 60 * 150).toISOString(),
    started_at: new Date(Date.now() - 1000 * 60 * 149).toISOString(),
    completed_at: new Date(Date.now() - 1000 * 60 * 148).toISOString(),
  },
  {
    id: "run_88917",
    workflow_type: "stock_mutation",
    distributor_id: "dist_5",
    distributor_code: "SMG01",
    distributor_name: "Semarang Distribusi Raya",
    worker_id: "wrk_02",
    status: "cancelled",
    current_step: "Manual cancellation requested by operator",
    progress_percent: 40,
    created_at: new Date(Date.now() - 1000 * 60 * 200).toISOString(),
    started_at: new Date(Date.now() - 1000 * 60 * 199).toISOString(),
    completed_at: new Date(Date.now() - 1000 * 60 * 195).toISOString(),
  },
];

export default function RunsHistoryPage() {
  const [runs, setRuns] = useState<AutomationRun[]>(INITIAL_RUNS);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedStatuses, setSelectedStatuses] = useState<Set<string>>(new Set());
  const [selectedWorkflows, setSelectedWorkflows] = useState<Set<string>>(new Set());
  const [isLoading, setIsLoading] = useState(false);
  const [cancelTargetRun, setCancelTargetRun] = useState<AutomationRun | null>(null);
  const [isCancelling, setIsCancelling] = useState(false);

  const { isConnected } = useSSE({
    url: process.env.NEXT_PUBLIC_SSE_URL || "/api/v1/events",
  });

  const loadRuns = useCallback(async () => {
    setIsLoading(true);
    try {
      const data = await api.getRuns(50);
      if (data && Array.isArray(data) && data.length > 0) {
        setRuns(data);
      }
    } catch {
      // Fallback
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadRuns();
    const interval = setInterval(loadRuns, 10000);
    return () => clearInterval(interval);
  }, [loadRuns]);

  const confirmCancel = async () => {
    if (!cancelTargetRun) return;
    const runId = cancelTargetRun.id;
    setIsCancelling(true);
    try {
      await api.cancelRun(runId);
      setRuns((prev) =>
        prev.map((r) =>
          r.id === runId ? { ...r, status: "cancelling", current_step: "Cancelling automation and releasing lock..." } : r
        )
      );
    } catch {
      setRuns((prev) =>
        prev.map((r) =>
          r.id === runId ? { ...r, status: "cancelling", current_step: "Cancelling automation and releasing lock..." } : r
        )
      );
    } finally {
      setIsCancelling(false);
      setCancelTargetRun(null);
    }
  };

  const metrics = useMemo(() => {
    const total = runs.length;
    const running = runs.filter((r) => r.status === "running" || r.status === "queued" || r.status === "cancelling").length;
    const completed = runs.filter((r) => r.status === "completed").length;
    const failed = runs.filter((r) => r.status === "failed").length;
    const cancelled = runs.filter((r) => r.status === "cancelled" || r.status === "cancelling").length;

    return { total, running, completed, failed, cancelled };
  }, [runs]);

  const statusFilterOptions: DataTableFacetedFilterOption[] = useMemo(() => [
    { label: "Queued", value: "queued", icon: Clock, count: runs.filter((r) => r.status === "queued").length },
    { label: "Running", value: "running", icon: Activity, count: runs.filter((r) => r.status === "running").length },
    { label: "Completed", value: "completed", icon: CheckCircle2, count: metrics.completed },
    { label: "Failed", value: "failed", icon: AlertCircle, count: metrics.failed },
    { label: "Cancelling", value: "cancelling", icon: Clock, count: runs.filter((r) => r.status === "cancelling").length },
    { label: "Cancelled", value: "cancelled", icon: StopCircle, count: runs.filter((r) => r.status === "cancelled").length },
  ], [runs, metrics]);

  const workflowFilterOptions: DataTableFacetedFilterOption[] = useMemo(() => [
    { label: "Inventory Adjustment", value: "inventory_adjustment", icon: Boxes, count: runs.filter((r) => r.workflow_type === "inventory_adjustment").length },
    { label: "Sales Extraction", value: "sales_extraction", icon: FileSpreadsheet, count: runs.filter((r) => r.workflow_type === "sales_extraction").length },
    { label: "Promo Comparison", value: "promotion_comparison", icon: TrendingUp, count: runs.filter((r) => r.workflow_type === "promotion_comparison").length },
    { label: "Stock Mutation", value: "stock_mutation", icon: ArrowLeftRight, count: runs.filter((r) => r.workflow_type === "stock_mutation").length },
    { label: "Clearance Stock", value: "clearance_stock", icon: Layers, count: runs.filter((r) => r.workflow_type === "clearance_stock").length },
    { label: "Initial Stock", value: "initial_stock", icon: Sparkles, count: runs.filter((r) => r.workflow_type === "initial_stock").length },
  ], [runs]);

  const filteredRuns = useMemo(() => {
    return runs.filter((r) => {
      const term = searchTerm.toLowerCase();
      const matchesSearch =
        r.id.toLowerCase().includes(term) ||
        (r.distributor_code && r.distributor_code.toLowerCase().includes(term)) ||
        (r.distributor_name && r.distributor_name.toLowerCase().includes(term)) ||
        (r.worker_id && r.worker_id.toLowerCase().includes(term)) ||
        r.workflow_type.toLowerCase().includes(term);

      if (!matchesSearch) return false;

      if (selectedStatuses.size > 0 && !selectedStatuses.has(r.status)) {
        return false;
      }

      if (selectedWorkflows.size > 0 && !selectedWorkflows.has(r.workflow_type)) {
        return false;
      }

      return true;
    });
  }, [runs, searchTerm, selectedStatuses, selectedWorkflows]);

  const isFiltered = searchTerm.length > 0 || selectedStatuses.size > 0 || selectedWorkflows.size > 0;

  const handleResetFilters = () => {
    setSearchTerm("");
    setSelectedStatuses(new Set());
    setSelectedWorkflows(new Set());
  };

  const getStatusBadge = (status: AutomationRun["status"]) => {
    switch (status) {
      case "running":
        return (
          <span className="inline-flex items-center gap-1.5 rounded-sm bg-cyan-500/10 px-2 py-0.5 text-[11px] font-mono font-semibold text-cyan-400 border border-cyan-500/20">
            <span className="size-1.5 rounded-full bg-cyan-400 animate-pulse" />
            RUNNING
          </span>
        );
      case "completed":
        return (
          <span className="inline-flex items-center gap-1.5 rounded-sm bg-emerald-500/10 px-2 py-0.5 text-[11px] font-mono font-semibold text-emerald-400 border border-emerald-500/20">
            <CheckCircle2 className="size-3" />
            COMPLETED
          </span>
        );
      case "failed":
        return (
          <span className="inline-flex items-center gap-1.5 rounded-sm bg-rose-500/10 px-2 py-0.5 text-[11px] font-mono font-semibold text-rose-400 border border-rose-500/20">
            <AlertCircle className="size-3" />
            FAILED
          </span>
        );
      case "cancelling":
        return (
          <span className="inline-flex items-center gap-1.5 rounded-sm bg-amber-500/10 px-2 py-0.5 text-[11px] font-mono font-semibold text-amber-400 border border-amber-500/20">
            <Clock className="size-3 animate-spin" />
            CANCELLING
          </span>
        );
      case "cancelled":
        return (
          <span className="inline-flex items-center rounded-sm bg-muted px-2 py-0.5 text-[11px] font-mono text-muted-foreground border border-border">
            CANCELLED
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center rounded-sm bg-muted px-2 py-0.5 text-[11px] font-mono text-muted-foreground">
            {status?.toUpperCase()}
          </span>
        );
    }
  };

  const [visibleColumns, setVisibleColumns] = useState<Record<string, boolean>>({
    runId: true,
    workflow: true,
    distributor: true,
    worker: true,
    status: true,
    progress: true,
    started: true,
    duration: true,
    actions: true,
  });

  const tableColumns = useMemo(() => [
    {
      id: "runId",
      label: "Run ID",
      isVisible: visibleColumns.runId ?? true,
      toggleVisibility: (v?: boolean) => setVisibleColumns((prev) => ({ ...prev, runId: v ?? !prev.runId })),
    },
    {
      id: "workflow",
      label: "Workflow",
      isVisible: visibleColumns.workflow ?? true,
      toggleVisibility: (v?: boolean) => setVisibleColumns((prev) => ({ ...prev, workflow: v ?? !prev.workflow })),
    },
    {
      id: "distributor",
      label: "Distributor",
      isVisible: visibleColumns.distributor ?? true,
      toggleVisibility: (v?: boolean) => setVisibleColumns((prev) => ({ ...prev, distributor: v ?? !prev.distributor })),
    },
    {
      id: "worker",
      label: "Worker Node",
      isVisible: visibleColumns.worker ?? true,
      toggleVisibility: (v?: boolean) => setVisibleColumns((prev) => ({ ...prev, worker: v ?? !prev.worker })),
    },
    {
      id: "status",
      label: "Status / Current Step",
      isVisible: visibleColumns.status ?? true,
      toggleVisibility: (v?: boolean) => setVisibleColumns((prev) => ({ ...prev, status: v ?? !prev.status })),
    },
    {
      id: "progress",
      label: "Progress",
      isVisible: visibleColumns.progress ?? true,
      toggleVisibility: (v?: boolean) => setVisibleColumns((prev) => ({ ...prev, progress: v ?? !prev.progress })),
    },
    {
      id: "started",
      label: "Started At",
      isVisible: visibleColumns.started ?? true,
      toggleVisibility: (v?: boolean) => setVisibleColumns((prev) => ({ ...prev, started: v ?? !prev.started })),
    },
    {
      id: "duration",
      label: "Duration",
      isVisible: visibleColumns.duration ?? true,
      toggleVisibility: (v?: boolean) => setVisibleColumns((prev) => ({ ...prev, duration: v ?? !prev.duration })),
    },
    {
      id: "actions",
      label: "Actions",
      isVisible: visibleColumns.actions ?? true,
      toggleVisibility: (v?: boolean) => setVisibleColumns((prev) => ({ ...prev, actions: v ?? !prev.actions })),
    },
  ], [visibleColumns]);

  return (
    <AppLayout sseConnected={isConnected}>
      <TooltipProvider>
        <div className="space-y-6">
          {/* Cockpit Header */}
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between border-b border-border/80 pb-4">
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl font-bold tracking-tight text-foreground font-mono flex items-center gap-2">
                  <History className="size-5 text-primary" />
                  Run History & Automation Execution Audit
                </h1>
                <Badge variant="outline" className="font-mono text-xs">
                  {runs.length} Total Runs
                </Badge>
                {/* Live Status Badge */}
                <div
                  className={cn(
                    "inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-mono border",
                    isConnected
                      ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/30"
                      : "bg-amber-500/10 text-amber-400 border-amber-500/30"
                  )}
                >
                  <span
                    className={cn(
                      "size-1.5 rounded-full",
                      isConnected ? "bg-emerald-400 animate-pulse" : "bg-amber-400"
                    )}
                  />
                  <span>{isConnected ? "SSE STREAM ACTIVE" : "POLLING"}</span>
                </div>
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                Unified automation audit for Inventory Adjustment, Sales Extraction, Promo Comparison, and Stock Mutation workflows.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={loadRuns}
                disabled={isLoading}
                className="h-8 text-xs font-mono gap-1.5 shadow-xs cursor-pointer"
              >
                <RefreshCw className={cn("size-3.5", isLoading && "animate-spin")} />
                Refresh Runs
              </Button>
            </div>
          </div>

          {/* Metric Grid with MetricCard */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <MetricCard
              title="Total Executions"
              value={metrics.total}
              description="Historical automation audit"
              icon={History}
              variant="default"
              subValue="Runs"
            />
            <MetricCard
              title="Running / Queued"
              value={metrics.running}
              description="Active automation threads"
              icon={Activity}
              variant={metrics.running > 0 ? "cyan" : "default"}
              badge={
                metrics.running > 0 ? (
                  <span className="inline-flex items-center gap-1 text-[11px] font-mono text-cyan-400 bg-cyan-500/10 px-1.5 py-0.5 rounded border border-cyan-500/20">
                    <span className="size-1.5 rounded-full bg-cyan-400 animate-pulse" />
                    LIVE
                  </span>
                ) : undefined
              }
            />
            <MetricCard
              title="Completed"
              value={metrics.completed}
              description="Successfully verified executions"
              icon={CheckCircle2}
              variant="success"
              subValue={`${Math.round((metrics.completed / (metrics.total || 1)) * 100)}%`}
            />
            <MetricCard
              title="Failed Runs"
              value={metrics.failed}
              description="Errored portal or worker steps"
              icon={AlertCircle}
              variant={metrics.failed > 0 ? "destructive" : "default"}
            />
            <MetricCard
              title="Cancelled Runs"
              value={metrics.cancelled}
              description="Reconciled & unlocked runs"
              icon={StopCircle}
              variant="default"
            />
          </div>

          {/* Filter Toolbar with DataTableToolbar & DataTableFacetedFilter */}
          <Card className="glass-panel border-border/80 p-3.5">
            <DataTableToolbar
              searchValue={searchTerm}
              onSearchChange={setSearchTerm}
              searchPlaceholder="Filter run ID, distributor code, name, workflow..."
              isFiltered={isFiltered}
              onReset={handleResetFilters}
              columns={tableColumns}
            >
              <DataTableFacetedFilter
                title="Run Status"
                options={statusFilterOptions}
                selectedValues={selectedStatuses}
                onSelect={setSelectedStatuses}
              />
              <DataTableFacetedFilter
                title="Workflow Type"
                options={workflowFilterOptions}
                selectedValues={selectedWorkflows}
                onSelect={setSelectedWorkflows}
              />
            </DataTableToolbar>
          </Card>

          {/* History Table */}
          <Card className="glass-panel border-border/80">
            <CardHeader className="py-3 px-4 border-b border-border/80 flex flex-row items-center justify-between">
              <div className="flex items-center gap-2">
                <CardTitle className="text-sm font-semibold font-mono">Automation Execution Runs</CardTitle>
                <Badge variant="secondary" className="text-[10px] font-mono">
                  {filteredRuns.length} Matching
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/40 border-b border-border/70">
                    {visibleColumns.runId && <TableHead className="font-mono text-[11px] font-bold w-[140px]">Run ID</TableHead>}
                    {visibleColumns.workflow && <TableHead className="font-mono text-[11px] font-bold">Workflow</TableHead>}
                    {visibleColumns.distributor && <TableHead className="font-mono text-[11px] font-bold">Distributor</TableHead>}
                    {visibleColumns.worker && <TableHead className="font-mono text-[11px] font-bold">Worker Node</TableHead>}
                    {visibleColumns.status && <TableHead className="font-mono text-[11px] font-bold min-w-[220px]">Status / Step</TableHead>}
                    {visibleColumns.progress && <TableHead className="font-mono text-[11px] font-bold w-[120px]">Progress</TableHead>}
                    {visibleColumns.started && <TableHead className="font-mono text-[11px] font-bold w-[130px]">Started</TableHead>}
                    {visibleColumns.duration && <TableHead className="font-mono text-[11px] font-bold w-[90px]">Duration</TableHead>}
                    {visibleColumns.actions && <TableHead className="text-right font-mono text-[11px] font-bold w-[140px]">Actions</TableHead>}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredRuns.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={9} className="text-center py-12 text-muted-foreground font-mono text-xs">
                        No automation runs matching current search and faceted filters.
                      </TableCell>
                    </TableRow>
                  ) : (
                    filteredRuns.map((r) => (
                      <TableRow key={r.id} className="hover:bg-muted/30 border-b border-border/40 transition-colors">
                        {visibleColumns.runId && (
                          <TableCell className="py-2.5">
                            <div className="flex items-center gap-1">
                              <Link
                                href={`/runs/${r.id}`}
                                className="font-mono text-xs font-bold text-cyan-400 hover:underline"
                              >
                                {r.id}
                              </Link>
                              <CopyButton text={r.id} iconOnly tooltipText="Copy ID" className="size-3.5" />
                            </div>
                          </TableCell>
                        )}
                        {visibleColumns.workflow && (
                          <TableCell className="py-2.5">
                            <span className="font-mono text-xs text-foreground uppercase tracking-tight">
                              {r.workflow_type.replace(/_/g, " ")}
                            </span>
                          </TableCell>
                        )}
                        {visibleColumns.distributor && (
                          <TableCell className="py-2.5">
                            <div className="flex flex-col">
                              <span className="font-mono text-xs font-bold text-foreground">{r.distributor_code || "-"}</span>
                              <span className="text-[10px] text-muted-foreground truncate max-w-[150px]">
                                {r.distributor_name}
                              </span>
                            </div>
                          </TableCell>
                        )}
                        {visibleColumns.worker && (
                          <TableCell className="font-mono text-xs text-muted-foreground py-2.5">
                            {r.worker_id ? (
                              <Link href={`/workers/${r.worker_id}`} className="hover:underline text-foreground/90 font-mono">
                                {r.worker_id}
                              </Link>
                            ) : (
                              "-"
                            )}
                          </TableCell>
                        )}
                        {visibleColumns.status && (
                          <TableCell className="py-2.5">
                            <div className="flex items-center gap-2">
                              {getStatusBadge(r.status)}
                              <span className="text-xs text-muted-foreground truncate max-w-[200px]" title={r.current_step}>
                                {r.current_step || "-"}
                              </span>
                            </div>
                          </TableCell>
                        )}
                        {visibleColumns.progress && (
                          <TableCell className="py-2.5">
                            <div className="space-y-1">
                              <Progress value={r.progress_percent || 0} className="h-1.5 bg-muted" />
                              <span className="text-[10px] font-mono text-muted-foreground">
                                {r.progress_percent || 0}%
                              </span>
                            </div>
                          </TableCell>
                        )}
                        {visibleColumns.started && (
                          <TableCell className="font-mono text-xs text-muted-foreground py-2.5">
                            <div className="flex flex-col">
                              <span className="text-foreground">{formatRelativeTime(r.started_at || r.created_at)}</span>
                              <span className="text-[10px] text-muted-foreground">{formatDate(r.started_at || r.created_at)}</span>
                            </div>
                          </TableCell>
                        )}
                        {visibleColumns.duration && (
                          <TableCell className="font-mono text-xs text-muted-foreground py-2.5">
                            {formatDuration(r.started_at, r.completed_at)}
                          </TableCell>
                        )}
                        {visibleColumns.actions && (
                          <TableCell className="text-right py-2.5">
                            <div className="flex items-center justify-end gap-1.5">
                              <Button
                                variant="outline"
                                size="xs"
                                render={<Link href={`/runs/${r.id}`} />}
                                className="h-6 font-mono text-[11px] gap-1 cursor-pointer"
                              >
                                <ExternalLink className="size-3" /> Inspect
                              </Button>
                              {(r.status === "running" || r.status === "queued") && (
                                <Button
                                  variant="destructive"
                                  size="xs"
                                  onClick={() => setCancelTargetRun(r)}
                                  className="h-6 font-mono text-[11px] gap-1 cursor-pointer"
                                >
                                  <StopCircle className="size-3" /> Cancel
                                </Button>
                              )}
                            </div>
                          </TableCell>
                        )}
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>

          {/* Confirmation Dialog for Safe Run Cancellation */}
          <Dialog
            open={!!cancelTargetRun}
            onOpenChange={(open) => {
              if (!open) setCancelTargetRun(null);
            }}
          >
            <DialogPopup className="sm:max-w-md">
              <DialogHeader>
                <DialogTitle className="font-mono flex items-center gap-2 text-rose-400">
                  <StopCircle className="size-5" />
                  Cancel Automation Run
                </DialogTitle>
                <DialogDescription className="font-mono text-xs">
                  You are requesting safe termination for execution ID{" "}
                  <strong className="text-foreground">{cancelTargetRun?.id}</strong>.
                </DialogDescription>
              </DialogHeader>

              <div className="py-3 text-xs space-y-2 border-y border-border/60 font-mono">
                <p className="text-muted-foreground">
                  This will trigger ARQ worker cancellation, close the browser context, reconcile run artifacts, and release the distributor mutex lock for{" "}
                  <strong className="text-foreground">{cancelTargetRun?.distributor_code}</strong>.
                </p>
              </div>

              <DialogFooter className="gap-2">
                <DialogClose render={<Button variant="outline" size="sm" className="font-mono text-xs" />}>
                  Keep Running
                </DialogClose>
                <Button
                  variant="destructive"
                  size="sm"
                  onClick={confirmCancel}
                  disabled={isCancelling}
                  className="font-mono text-xs gap-1.5 cursor-pointer"
                >
                  {isCancelling ? "Terminating..." : "Confirm Cancellation"}
                </Button>
              </DialogFooter>
            </DialogPopup>
          </Dialog>
        </div>
      </TooltipProvider>
    </AppLayout>
  );
}
