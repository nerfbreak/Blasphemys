"use client";

import React, { useEffect, useState, useCallback, useMemo } from "react";
import Link from "next/link";
import { AppLayout } from "@/components/layout/app-layout";
import { useSSE } from "@/lib/sse-client";
import {
  DashboardMetrics,
  DistributorSummary,
  WorkerSummary,
  AutomationRun,
  api,
} from "@/lib/api-client";
import { formatDate, formatDuration, formatRelativeTime } from "@/lib/utils";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { MetricCard } from "@/components/ui/metric-card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuGroup,
  DropdownMenuLabel,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import {
  Activity,
  Cpu,
  Store,
  Radio,
  RefreshCw,
  ArrowRight,
  CheckCircle2,
  AlertTriangle,
  PlayCircle,
  XCircle,
  Lock,
  Unlock,
  Plus,
  Boxes,
  FileSpreadsheet,
  ArrowLeftRight,
  TrendingUp,
  Percent,
  Layers,
  Clock,
  ChevronRight,
  ExternalLink,
  ShieldCheck,
  Server,
  Zap,
} from "lucide-react";

export default function DashboardPage() {
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [activeTab, setActiveTab] = useState<string>("overview");

  const [metrics, setMetrics] = useState<DashboardMetrics>({
    total_workers: 4,
    standby_workers: 3,
    busy_workers: 1,
    offline_workers: 0,
    active_tasks: 1,
    total_runs_today: 12,
    distributors_active_count: 1,
    distributors_total_count: 95,
  });

  const [workers, setWorkers] = useState<WorkerSummary[]>([
    { id: "wrk_01", name: "worker-playwright-01", status: "busy", current_job_id: "run_88921", last_heartbeat_at: new Date(Date.now() - 1000 * 8).toISOString() },
    { id: "wrk_02", name: "worker-playwright-02", status: "standby", current_job_id: null, last_heartbeat_at: new Date(Date.now() - 1000 * 14).toISOString() },
    { id: "wrk_03", name: "worker-playwright-03", status: "standby", current_job_id: null, last_heartbeat_at: new Date(Date.now() - 1000 * 5).toISOString() },
    { id: "wrk_04", name: "worker-playwright-04", status: "standby", current_job_id: null, last_heartbeat_at: new Date(Date.now() - 1000 * 11).toISOString() },
  ]);

  const [distributors, setDistributors] = useState<DistributorSummary[]>([
    { id: "dist_1", code: "BDG01", name: "Bandung Utama Distribusi", warehouse: "GUDANG UTAMA BDG", is_active: true, status: "running", active_run_id: "run_88921" },
    { id: "dist_2", code: "JKT02", name: "Jakarta Logistik Sentra", warehouse: "DC CAKUNG", is_active: true, status: "idle", active_run_id: null },
    { id: "dist_3", code: "SBY01", name: "Surabaya Jaya Abadi", warehouse: "RUNGKUT CENTRAL", is_active: true, status: "idle", active_run_id: null },
    { id: "dist_4", code: "MDN01", name: "Medan Prima Niaga", warehouse: "KIM MEDAN", is_active: true, status: "idle", active_run_id: null },
  ]);

  const [runs, setRuns] = useState<AutomationRun[]>([
    { id: "run_88921", workflow_type: "inventory_adjustment", distributor_id: "dist_1", distributor_code: "BDG01", distributor_name: "Bandung Utama Distribusi", worker_id: "wrk_01", status: "running", current_step: "Applying adjustments in Newspage UI (row 42/85)", progress_percent: 54, created_at: new Date(Date.now() - 1000 * 60 * 4).toISOString(), started_at: new Date(Date.now() - 1000 * 60 * 3).toISOString() },
    { id: "run_88920", workflow_type: "sales_extraction", distributor_id: "dist_2", distributor_code: "JKT02", distributor_name: "Jakarta Logistik Sentra", worker_id: "wrk_02", status: "completed", current_step: "Export verified and archived in storage", progress_percent: 100, created_at: new Date(Date.now() - 1000 * 60 * 25).toISOString(), started_at: new Date(Date.now() - 1000 * 60 * 24).toISOString(), completed_at: new Date(Date.now() - 1000 * 60 * 18).toISOString() },
    { id: "run_88919", workflow_type: "stock_mutation", distributor_id: "dist_3", distributor_code: "SBY01", distributor_name: "Surabaya Jaya Abadi", worker_id: "wrk_03", status: "failed", current_step: "Navigation timeout on logon.aspx", progress_percent: 30, created_at: new Date(Date.now() - 1000 * 60 * 65).toISOString(), started_at: new Date(Date.now() - 1000 * 60 * 64).toISOString(), completed_at: new Date(Date.now() - 1000 * 60 * 62).toISOString() },
    { id: "run_88918", workflow_type: "promotion_comparison", distributor_id: "dist_4", distributor_code: "MDN01", distributor_name: "Medan Prima Niaga", worker_id: "wrk_04", status: "completed", current_step: "Promo variance report generated", progress_percent: 100, created_at: new Date(Date.now() - 1000 * 60 * 120).toISOString(), started_at: new Date(Date.now() - 1000 * 60 * 119).toISOString(), completed_at: new Date(Date.now() - 1000 * 60 * 112).toISOString() },
  ]);

  const loadData = useCallback(async () => {
    setIsRefreshing(true);
    try {
      const [m, w, d, r] = await Promise.allSettled([
        api.getDashboardMetrics(),
        api.getWorkers(),
        api.getDistributors(),
        api.getRuns(15),
      ]);
      if (m.status === "fulfilled") setMetrics(m.value);
      if (w.status === "fulfilled") setWorkers(w.value);
      if (d.status === "fulfilled") setDistributors(d.value);
      if (r.status === "fulfilled") setRuns(r.value);
    } catch {
      // Retain fallback / current state
    } finally {
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSSEEvent = useCallback((event: { event: string; data: unknown }) => {
    if (!event?.data) return;
    const payload = event.data as Record<string, unknown>;

    // Real-time run updates
    if (payload.run_id && typeof payload.run_id === "string") {
      const runId = payload.run_id;
      setRuns((prev) => {
        const idx = prev.findIndex((r) => r.id === runId);
        const updatedItem: Partial<AutomationRun> = {
          status: (payload.status as AutomationRun["status"]) || prev[idx]?.status,
          current_step: (payload.step as string) || (payload.current_step as string) || prev[idx]?.current_step,
          progress_percent: typeof payload.progress === "number" ? payload.progress : prev[idx]?.progress_percent,
        };
        if (idx >= 0) {
          const next = [...prev];
          next[idx] = { ...next[idx], ...updatedItem };
          return next;
        }
        return prev;
      });
    }

    // Refresh telemetry on worker or distributor state changes
    if (event.event === "worker_heartbeat" || event.event === "distributor_lock" || event.event === "run_update") {
      loadData();
    }
  }, [loadData]);

  const { isConnected } = useSSE({
    url: process.env.NEXT_PUBLIC_SSE_URL || "/api/v1/events",
    onEvent: handleSSEEvent,
  });

  // Calculate dynamic stats
  const calculatedSuccessStats = useMemo(() => {
    const finishedRuns = runs.filter((r) => r.status === "completed" || r.status === "failed");
    if (finishedRuns.length === 0) {
      return { rate: 100, failedCount: 0, total: 0 };
    }
    const failed = finishedRuns.filter((r) => r.status === "failed").length;
    const rate = Math.round(((finishedRuns.length - failed) / finishedRuns.length) * 100);
    return { rate, failedCount: failed, total: finishedRuns.length };
  }, [runs]);

  const activeWorkersCount = useMemo(() => {
    return workers.filter((w) => w.status === "busy" || w.status === "standby").length;
  }, [workers]);

  const activeRuns = useMemo(() => {
    return runs.filter((r) => r.status === "running" || r.status === "queued" || r.status === "cancelling");
  }, [runs]);

  const availableDistributorsCount = Math.max(0, metrics.distributors_total_count - metrics.distributors_active_count);

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "running":
        return (
          <Badge variant="outline" className="border-cyan-500/30 text-cyan-400 bg-cyan-500/10 gap-1.5 font-mono text-[11px]">
            <PlayCircle className="size-3 animate-spin" /> RUNNING
          </Badge>
        );
      case "completed":
        return (
          <Badge variant="outline" className="border-emerald-500/30 text-emerald-400 bg-emerald-500/10 gap-1.5 font-mono text-[11px]">
            <CheckCircle2 className="size-3" /> COMPLETED
          </Badge>
        );
      case "failed":
        return (
          <Badge variant="destructive" className="gap-1.5 font-mono text-[11px]">
            <XCircle className="size-3" /> FAILED
          </Badge>
        );
      case "cancelling":
        return (
          <Badge variant="outline" className="border-amber-500/30 text-amber-400 bg-amber-500/10 gap-1.5 font-mono text-[11px]">
            <Clock className="size-3 animate-spin" /> CANCELLING
          </Badge>
        );
      case "cancelled":
        return (
          <Badge variant="secondary" className="gap-1.5 font-mono text-[11px] text-muted-foreground">
            CANCELLED
          </Badge>
        );
      case "queued":
        return (
          <Badge variant="outline" className="border-border text-muted-foreground bg-muted/40 gap-1.5 font-mono text-[11px]">
            QUEUED
          </Badge>
        );
      default:
        return <Badge variant="secondary" className="font-mono text-[11px]">{status.toUpperCase()}</Badge>;
    }
  };

  return (
    <AppLayout sseConnected={isConnected}>
      <div className="flex flex-col gap-6">
        {/* 1. Header Section */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-border/60 pb-5">
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                Operations Dashboard
              </h1>
              {/* Live SSE Status Badge */}
              <div
                className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-mono border transition-colors ${
                  isConnected
                    ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/30"
                    : "bg-amber-500/10 text-amber-400 border-amber-500/30"
                }`}
                title={isConnected ? "SSE telemetry link active" : "Disconnected from live event stream"}
              >
                <span
                  className={`size-2 rounded-full ${
                    isConnected ? "bg-emerald-400 animate-pulse" : "bg-amber-400"
                  }`}
                />
                <span>{isConnected ? "LIVE SSE" : "OFFLINE"}</span>
              </div>
            </div>
            <p className="text-xs sm:text-sm text-muted-foreground mt-1">
              Real-time orchestration & telemetry for Newspage distributor fleet
            </p>
          </div>

          <div className="flex items-center gap-2.5 self-start sm:self-auto">
            {/* Quick Workflow Launcher Button */}
            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <Button variant="default" size="sm" className="gap-2 shadow-xs cursor-pointer">
                    <Plus className="size-4" />
                    <span>New Run</span>
                  </Button>
                }
              />
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuGroup>
                  <DropdownMenuLabel>Launch Workflow</DropdownMenuLabel>
                  <DropdownMenuItem render={<Link href="/inventory-adjustment" className="flex items-center gap-2" />}>
                    <Boxes className="size-4 text-primary" />
                    <span>Inventory Adjustment</span>
                  </DropdownMenuItem>
                  <DropdownMenuItem render={<Link href="/sales-extraction" className="flex items-center gap-2" />}>
                    <FileSpreadsheet className="size-4 text-emerald-400" />
                    <span>Sales Extraction</span>
                  </DropdownMenuItem>
                  <DropdownMenuItem render={<Link href="/stock-mutation" className="flex items-center gap-2" />}>
                    <ArrowLeftRight className="size-4 text-cyan-400" />
                    <span>Stock Mutation</span>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem render={<Link href="/promotion-comparison" className="flex items-center gap-2" />}>
                    <TrendingUp className="size-4 text-amber-400" />
                    <span>Promotion Comparison</span>
                  </DropdownMenuItem>
                  <DropdownMenuItem render={<Link href="/clearance-stock" className="flex items-center gap-2" />}>
                    <Layers className="size-4 text-purple-400" />
                    <span>Clearance Stock</span>
                  </DropdownMenuItem>
                  <DropdownMenuItem render={<Link href="/initial-stock" className="flex items-center gap-2" />}>
                    <Zap className="size-4 text-blue-400" />
                    <span>Initial Stock</span>
                  </DropdownMenuItem>
                </DropdownMenuGroup>
              </DropdownMenuContent>
            </DropdownMenu>

            {/* Manual Refresh Button */}
            <Button
              variant="outline"
              size="sm"
              onClick={loadData}
              disabled={isRefreshing}
              className="gap-2 shadow-xs cursor-pointer"
            >
              <RefreshCw className={`size-3.5 ${isRefreshing ? "animate-spin" : ""}`} />
              <span>{isRefreshing ? "Syncing..." : "Refresh"}</span>
            </Button>
          </div>
        </div>

        {/* 2. Tabbed Navigation */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="gap-6">
          <TabsList variant="underline" className="w-full justify-start overflow-x-auto border-border no-scrollbar flex-nowrap">
            <TabsTrigger value="overview" className="gap-2 text-xs sm:text-sm font-medium shrink-0">
              <Activity className="size-4" />
              <span>Overview</span>
            </TabsTrigger>
            <TabsTrigger value="queue" className="gap-2 text-xs sm:text-sm font-medium shrink-0">
              <PlayCircle className="size-4" />
              <span>Live Queue & Active Runs</span>
              {activeRuns.length > 0 && (
                <span className="ml-1 px-1.5 py-0.2 rounded-full text-[10px] font-mono bg-cyan-500/20 text-cyan-400 border border-cyan-500/30">
                  {activeRuns.length}
                </span>
              )}
            </TabsTrigger>
            <TabsTrigger value="telemetry" className="gap-2 text-xs sm:text-sm font-medium shrink-0">
              <Cpu className="size-4" />
              <span>Worker Fleet Telemetry</span>
              <span className="ml-1 px-1.5 py-0.2 rounded-full text-[10px] font-mono bg-muted text-muted-foreground border border-border">
                {workers.length}
              </span>
            </TabsTrigger>
          </TabsList>

          {/* 3. Overview Tab Content */}
          <TabsContent value="overview" className="flex flex-col gap-6 mt-0">
            {/* 4-Card Metric Grid */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {/* Metric 1: Active Automation Runs */}
              <MetricCard
                title="Active Automation Runs"
                value={metrics.active_tasks}
                subValue={`/ ${metrics.total_workers} Cap`}
                description={`${metrics.total_runs_today} total runs executed today`}
                icon={Activity}
                variant="cyan"
                badge={
                  metrics.active_tasks > 0 ? (
                    <span className="inline-flex items-center gap-1 text-[11px] font-mono font-medium text-cyan-400 bg-cyan-500/10 px-2 py-0.5 rounded border border-cyan-500/20">
                      <span className="size-1.5 rounded-full bg-cyan-400 animate-pulse" />
                      RUNNING
                    </span>
                  ) : (
                    <span className="inline-flex items-center text-[11px] font-mono text-muted-foreground bg-muted/60 px-2 py-0.5 rounded border border-border">
                      IDLE
                    </span>
                  )
                }
                delta={{
                  value: `${metrics.active_tasks} of ${metrics.total_workers} max`,
                  trend: metrics.active_tasks > 0 ? "neutral" : "neutral",
                  label: "fleet capacity",
                }}
              />

              {/* Metric 2: Connected Workers */}
              <MetricCard
                title="Connected Workers"
                value={activeWorkersCount}
                subValue={`/ ${metrics.total_workers} Nodes`}
                description={`${metrics.busy_workers} busy, ${metrics.standby_workers} standby, ${metrics.offline_workers} offline`}
                icon={Cpu}
                variant={metrics.offline_workers > 0 ? "warning" : "purple"}
                delta={{
                  value: `${metrics.standby_workers} ready`,
                  trend: "up",
                  label: "heartbeat healthy (15s)",
                }}
              />

              {/* Metric 3: Distributor Fleet */}
              <MetricCard
                title="Distributor Fleet"
                value={metrics.distributors_total_count}
                subValue={`${metrics.distributors_active_count} Locked`}
                description={`${availableDistributorsCount} distributors available for runs`}
                icon={Store}
                variant={metrics.distributors_active_count > 0 ? "warning" : "default"}
                delta={{
                  value: `${availableDistributorsCount} unlock`,
                  trend: "neutral",
                  label: "PostgreSQL mutex active",
                }}
              />

              {/* Metric 4: 24h Success Rate */}
              <MetricCard
                title="24h Success Rate"
                value={`${calculatedSuccessStats.rate}%`}
                subValue={`${calculatedSuccessStats.failedCount} Failed`}
                description={
                  calculatedSuccessStats.failedCount === 0
                    ? "Zero execution errors recorded"
                    : `${calculatedSuccessStats.failedCount} failed of ${calculatedSuccessStats.total} completed runs`
                }
                icon={Percent}
                variant={calculatedSuccessStats.rate >= 90 ? "success" : "destructive"}
                delta={{
                  value: `${calculatedSuccessStats.rate}%`,
                  trend: calculatedSuccessStats.rate >= 90 ? "up" : "down",
                  label: "pass rate",
                }}
              />
            </div>

            {/* 2-Column Split */}
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-7">
              {/* Left Column (col-span-4): Recent Execution Activity */}
              <div className="lg:col-span-4 flex flex-col">
                <Card className="flex flex-col h-full overflow-hidden shadow-xs">
                  <CardHeader className="flex flex-row items-center justify-between border-b border-border bg-muted/20 px-5 py-3.5">
                    <div>
                      <div className="flex items-center gap-2">
                        <Activity className="size-4 text-primary" />
                        <CardTitle className="text-sm font-semibold">Recent Execution Activity</CardTitle>
                      </div>
                      <CardDescription className="text-xs mt-0.5">
                        Latest automation pipeline triggers and execution statuses.
                      </CardDescription>
                    </div>
                    <Button variant="ghost" size="xs" asChild className="gap-1 text-xs text-muted-foreground hover:text-foreground">
                      <Link href="/runs">
                        All Runs <ArrowRight className="size-3.5" />
                      </Link>
                    </Button>
                  </CardHeader>
                  <CardContent className="p-0 flex-1">
                    <Table>
                      <TableHeader>
                        <TableRow className="border-border hover:bg-transparent">
                          <TableHead className="w-[110px] pl-5 text-xs font-mono">Run ID</TableHead>
                          <TableHead className="text-xs">Workflow</TableHead>
                          <TableHead className="text-xs">Distributor</TableHead>
                          <TableHead className="w-[120px] text-xs">Status</TableHead>
                          <TableHead className="w-[130px] text-xs">Progress</TableHead>
                          <TableHead className="text-right pr-5 text-xs">Action</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {runs.length === 0 ? (
                          <TableRow>
                            <TableCell colSpan={6} className="text-center py-10 text-muted-foreground text-xs">
                              No automation runs logged.
                            </TableCell>
                          </TableRow>
                        ) : (
                          runs.slice(0, 6).map((run) => {
                            const durationStr = formatDuration(run.started_at, run.completed_at);
                            return (
                              <TableRow key={run.id} className="border-border hover:bg-muted/40">
                                <TableCell className="font-mono text-xs font-medium pl-5">
                                  <Link
                                    href={`/runs/${run.id}`}
                                    className="hover:underline text-foreground inline-flex items-center gap-1 group"
                                  >
                                    <span>{run.id}</span>
                                    <ChevronRight className="size-3 opacity-0 group-hover:opacity-100 transition-opacity" />
                                  </Link>
                                </TableCell>
                                <TableCell>
                                  <div className="flex flex-col">
                                    <span className="text-xs font-medium text-foreground capitalize">
                                      {run.workflow_type.replace(/_/g, " ")}
                                    </span>
                                    <span className="text-[11px] font-mono text-muted-foreground">
                                      {durationStr !== "-" ? `dur: ${durationStr}` : formatRelativeTime(run.created_at)}
                                    </span>
                                  </div>
                                </TableCell>
                                <TableCell>
                                  <div className="flex flex-col">
                                    <span className="text-xs font-medium text-foreground font-mono">
                                      {run.distributor_code || "—"}
                                    </span>
                                    <span className="text-[11px] text-muted-foreground truncate max-w-[140px]">
                                      {run.distributor_name || "Unknown"}
                                    </span>
                                  </div>
                                </TableCell>
                                <TableCell>
                                  {getStatusBadge(run.status)}
                                </TableCell>
                                <TableCell>
                                  <div className="flex flex-col gap-1">
                                    <div className="flex justify-between text-[10px] font-mono text-muted-foreground">
                                      <span>{run.progress_percent ?? 0}%</span>
                                    </div>
                                    <Progress value={run.progress_percent ?? 0} className="h-1.5" />
                                  </div>
                                </TableCell>
                                <TableCell className="text-right pr-5">
                                  <Button variant="outline" size="xs" asChild className="shadow-xs text-xs font-mono">
                                    <Link href={`/runs/${run.id}`}>
                                      Inspect
                                    </Link>
                                  </Button>
                                </TableCell>
                              </TableRow>
                            );
                          })
                        )}
                      </TableBody>
                    </Table>
                  </CardContent>
                </Card>
              </div>

              {/* Right Column (col-span-3): Distributor Lock Status & Worker Health Monitor Cards */}
              <div className="lg:col-span-3 flex flex-col gap-6">
                {/* Card 1: Distributor Lock Status */}
                <Card className="shadow-xs overflow-hidden">
                  <CardHeader className="flex flex-row items-center justify-between border-b border-border bg-muted/20 px-5 py-3.5">
                    <div>
                      <div className="flex items-center gap-2">
                        <Store className="size-4 text-primary" />
                        <CardTitle className="text-sm font-semibold">Distributor Lock Mutex</CardTitle>
                      </div>
                      <CardDescription className="text-xs mt-0.5">
                        PostgreSQL single-run concurrency state
                      </CardDescription>
                    </div>
                    <Button variant="ghost" size="xs" asChild className="gap-1 text-xs text-muted-foreground hover:text-foreground">
                      <Link href="/distributors">
                        Fleet <ExternalLink className="size-3" />
                      </Link>
                    </Button>
                  </CardHeader>
                  <CardContent className="p-3.5 space-y-2">
                    {distributors.slice(0, 4).map((d) => {
                      const isRunning = d.status === "running" || !!d.active_run_id;
                      return (
                        <div
                          key={d.id}
                          className="flex items-center justify-between rounded-md border border-border/70 bg-card/60 px-3 py-2 text-xs transition-colors hover:bg-muted/40"
                        >
                          <div className="flex items-center gap-2.5">
                            {isRunning ? (
                              <Lock className="size-3.5 text-amber-400 shrink-0" />
                            ) : (
                              <Unlock className="size-3.5 text-muted-foreground/60 shrink-0" />
                            )}
                            <div className="flex flex-col">
                              <span className="font-mono font-medium text-foreground text-xs">
                                {d.code} — <span className="font-sans font-normal text-muted-foreground">{d.name}</span>
                              </span>
                              <span className="text-[11px] text-muted-foreground">
                                {d.warehouse}
                              </span>
                            </div>
                          </div>
                          <Badge
                            variant={isRunning ? "outline" : "secondary"}
                            className={`text-[10px] font-mono ${
                              isRunning
                                ? "border-amber-500/30 text-amber-400 bg-amber-500/10"
                                : "text-muted-foreground"
                            }`}
                          >
                            {isRunning ? "LOCKED" : "READY"}
                          </Badge>
                        </div>
                      );
                    })}
                  </CardContent>
                </Card>

                {/* Card 2: Worker Health Monitor */}
                <Card className="shadow-xs overflow-hidden">
                  <CardHeader className="flex flex-row items-center justify-between border-b border-border bg-muted/20 px-5 py-3.5">
                    <div>
                      <div className="flex items-center gap-2">
                        <Cpu className="size-4 text-primary" />
                        <CardTitle className="text-sm font-semibold">Worker Node Health</CardTitle>
                      </div>
                      <CardDescription className="text-xs mt-0.5">
                        Heartbeat interval & job dispatch nodes
                      </CardDescription>
                    </div>
                    <Button variant="ghost" size="xs" asChild className="gap-1 text-xs text-muted-foreground hover:text-foreground">
                      <Link href="/workers">
                        Nodes <ExternalLink className="size-3" />
                      </Link>
                    </Button>
                  </CardHeader>
                  <CardContent className="p-3.5 space-y-2">
                    {workers.slice(0, 4).map((w) => {
                      const isBusy = w.status === "busy";
                      const isStandby = w.status === "standby";
                      return (
                        <div
                          key={w.id}
                          className="flex items-center justify-between rounded-md border border-border/70 bg-card/60 px-3 py-2 text-xs transition-colors hover:bg-muted/40"
                        >
                          <div className="flex items-center gap-2.5">
                            <span
                              className={`size-2 rounded-full shrink-0 ${
                                isBusy
                                  ? "bg-amber-400 animate-pulse"
                                  : isStandby
                                  ? "bg-emerald-400"
                                  : "bg-muted-foreground"
                              }`}
                            />
                            <div className="flex flex-col">
                              <span className="font-mono font-medium text-foreground text-xs">
                                {w.name}
                              </span>
                              <span className="text-[10px] font-mono text-muted-foreground">
                                {w.current_job_id ? `Job: ${w.current_job_id}` : `Beat: ${formatRelativeTime(w.last_heartbeat_at)}`}
                              </span>
                            </div>
                          </div>
                          <Badge
                            variant={isBusy ? "outline" : isStandby ? "outline" : "secondary"}
                            className={`text-[10px] font-mono capitalize ${
                              isBusy
                                ? "border-amber-500/30 text-amber-400 bg-amber-500/10"
                                : isStandby
                                ? "border-emerald-500/30 text-emerald-400 bg-emerald-500/10"
                                : "text-muted-foreground"
                            }`}
                          >
                            {w.status}
                          </Badge>
                        </div>
                      );
                    })}
                  </CardContent>
                </Card>
              </div>
            </div>
          </TabsContent>

          {/* 4. Live Queue & Active Runs Tab */}
          <TabsContent value="queue" className="flex flex-col gap-6 mt-0">
            <Card className="overflow-hidden shadow-xs">
              <CardHeader className="border-b border-border bg-muted/20 px-6 py-4">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                  <div>
                    <CardTitle className="text-base font-semibold">Live Automation Pipeline</CardTitle>
                    <CardDescription className="text-xs mt-0.5">
                      All executing, queued, and cancelling runs across the distributor cluster.
                    </CardDescription>
                  </div>
                  <Badge variant="outline" className="w-fit font-mono text-xs text-cyan-400 border-cyan-500/30 bg-cyan-500/10">
                    {activeRuns.length} Active Automation Tasks
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow className="border-border hover:bg-transparent">
                      <TableHead className="w-[120px] pl-6 text-xs font-mono">Run ID</TableHead>
                      <TableHead className="text-xs">Workflow</TableHead>
                      <TableHead className="text-xs">Distributor</TableHead>
                      <TableHead className="text-xs">Worker</TableHead>
                      <TableHead className="w-[130px] text-xs">Status</TableHead>
                      <TableHead className="text-xs min-w-[220px]">Current Step</TableHead>
                      <TableHead className="w-[140px] text-xs">Progress</TableHead>
                      <TableHead className="text-right pr-6 text-xs">Action</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {runs.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={8} className="text-center py-12 text-muted-foreground text-xs">
                          No active or recent runs in the queue.
                        </TableCell>
                      </TableRow>
                    ) : (
                      runs.map((run) => (
                        <TableRow key={run.id} className="border-border hover:bg-muted/40">
                          <TableCell className="font-mono text-xs font-semibold pl-6">
                            {run.id}
                          </TableCell>
                          <TableCell>
                            <span className="text-xs font-medium text-foreground capitalize">
                              {run.workflow_type.replace(/_/g, " ")}
                            </span>
                          </TableCell>
                          <TableCell>
                            <div className="flex flex-col">
                              <span className="text-xs font-medium text-foreground font-mono">
                                {run.distributor_code || "—"}
                              </span>
                              <span className="text-[11px] text-muted-foreground truncate max-w-[180px]">
                                {run.distributor_name || "Unknown"}
                              </span>
                            </div>
                          </TableCell>
                          <TableCell className="font-mono text-xs text-muted-foreground">
                            {run.worker_id || "Unassigned"}
                          </TableCell>
                          <TableCell>
                            {getStatusBadge(run.status)}
                          </TableCell>
                          <TableCell>
                            <span className="text-xs text-muted-foreground line-clamp-1" title={run.current_step}>
                              {run.current_step || "—"}
                            </span>
                          </TableCell>
                          <TableCell>
                            <div className="flex flex-col gap-1.5">
                              <div className="flex justify-between text-[10px] font-mono text-muted-foreground">
                                <span>{run.progress_percent ?? 0}%</span>
                              </div>
                              <Progress value={run.progress_percent ?? 0} className="h-1.5" />
                            </div>
                          </TableCell>
                          <TableCell className="text-right pr-6">
                            <Button variant="outline" size="xs" asChild className="shadow-xs text-xs font-mono">
                              <Link href={`/runs/${run.id}`}>
                                View Details
                              </Link>
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          {/* 5. Worker Fleet Telemetry Tab */}
          <TabsContent value="telemetry" className="flex flex-col gap-6 mt-0">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <Card className="shadow-xs p-4 border-border/80">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-muted-foreground">Total Worker Nodes</span>
                  <Server className="size-4 text-muted-foreground" />
                </div>
                <div className="mt-2 text-2xl font-bold font-mono text-foreground">
                  {metrics.total_workers}
                </div>
                <p className="text-[11px] text-muted-foreground mt-1">Configured ARQ consumers</p>
              </Card>

              <Card className="shadow-xs p-4 border-emerald-500/30">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-emerald-400 font-medium">Standby Nodes</span>
                  <CheckCircle2 className="size-4 text-emerald-400" />
                </div>
                <div className="mt-2 text-2xl font-bold font-mono text-emerald-400">
                  {metrics.standby_workers}
                </div>
                <p className="text-[11px] text-muted-foreground mt-1">Ready for instant job pickup</p>
              </Card>

              <Card className="shadow-xs p-4 border-amber-500/30">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-amber-400 font-medium">Busy Nodes</span>
                  <PlayCircle className="size-4 text-amber-400" />
                </div>
                <div className="mt-2 text-2xl font-bold font-mono text-amber-400">
                  {metrics.busy_workers}
                </div>
                <p className="text-[11px] text-muted-foreground mt-1">Executing Playwright browser</p>
              </Card>

              <Card className="shadow-xs p-4 border-rose-500/30">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-rose-400 font-medium">Offline / Stale Nodes</span>
                  <AlertTriangle className="size-4 text-rose-400" />
                </div>
                <div className="mt-2 text-2xl font-bold font-mono text-rose-400">
                  {metrics.offline_workers}
                </div>
                <p className="text-[11px] text-muted-foreground mt-1">Heartbeat timeout &gt; 180s</p>
              </Card>
            </div>

            <Card className="overflow-hidden shadow-xs">
              <CardHeader className="flex flex-row items-center justify-between border-b border-border bg-muted/20 px-6 py-4">
                <div>
                  <CardTitle className="text-base font-semibold">Worker Node Fleet Telemetry</CardTitle>
                  <CardDescription className="text-xs mt-0.5">
                    Real-time status of backend ARQ Playwright executor processes and health heartbeats.
                  </CardDescription>
                </div>
                <Button variant="outline" size="xs" asChild className="gap-1.5 font-mono text-xs shadow-xs">
                  <Link href="/workers">
                    Manage Fleet <ArrowRight className="size-3.5" />
                  </Link>
                </Button>
              </CardHeader>
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow className="border-border hover:bg-transparent">
                      <TableHead className="w-[180px] pl-6 text-xs font-mono">Worker Name</TableHead>
                      <TableHead className="w-[120px] text-xs">Status</TableHead>
                      <TableHead className="text-xs">Assigned Run</TableHead>
                      <TableHead className="text-xs">Last Heartbeat</TableHead>
                      <TableHead className="text-xs">Heartbeat Status</TableHead>
                      <TableHead className="text-right pr-6 text-xs">Action</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {workers.map((w) => {
                      const isBusy = w.status === "busy";
                      const isStandby = w.status === "standby";
                      return (
                        <TableRow key={w.id} className="border-border hover:bg-muted/40">
                          <TableCell className="font-mono text-xs font-semibold pl-6 flex items-center gap-2">
                            <Cpu className="size-3.5 text-primary shrink-0" />
                            <span>{w.name}</span>
                          </TableCell>
                          <TableCell>
                            <Badge
                              variant={isBusy ? "outline" : isStandby ? "outline" : "secondary"}
                              className={`text-[11px] font-mono capitalize ${
                                isBusy
                                  ? "border-amber-500/30 text-amber-400 bg-amber-500/10"
                                  : isStandby
                                  ? "border-emerald-500/30 text-emerald-400 bg-emerald-500/10"
                                  : "text-muted-foreground"
                              }`}
                            >
                              {w.status}
                            </Badge>
                          </TableCell>
                          <TableCell className="font-mono text-xs">
                            {w.current_job_id ? (
                              <Link href={`/runs/${w.current_job_id}`} className="text-cyan-400 hover:underline inline-flex items-center gap-1">
                                <span>{w.current_job_id}</span>
                                <ExternalLink className="size-3" />
                              </Link>
                            ) : (
                              <span className="text-muted-foreground">—</span>
                            )}
                          </TableCell>
                          <TableCell className="font-mono text-xs text-muted-foreground">
                            {formatDate(w.last_heartbeat_at)}
                          </TableCell>
                          <TableCell>
                            <span className="inline-flex items-center gap-1 text-[11px] font-mono text-emerald-400">
                              <ShieldCheck className="size-3.5 text-emerald-400" />
                              <span>{formatRelativeTime(w.last_heartbeat_at)}</span>
                            </span>
                          </TableCell>
                          <TableCell className="text-right pr-6">
                            <Button variant="outline" size="xs" asChild className="shadow-xs font-mono text-xs">
                              <Link href="/workers">
                                View
                              </Link>
                            </Button>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </AppLayout>
  );
}
