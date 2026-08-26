"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
import Link from "next/link";
import { AppLayout } from "@/components/layout/app-layout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { CopyButton } from "@/components/ui/copy-button";
import { MetricCard } from "@/components/ui/metric-card";
import { DataTableToolbar } from "@/components/ui/data-table-toolbar";
import { DataTableFacetedFilter, type DataTableFacetedFilterOption } from "@/components/ui/data-table-faceted-filter";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { api, WorkerSummary } from "@/lib/api-client";
import { formatRelativeTime, formatDate, cn } from "@/lib/utils";
import { useSSE } from "@/lib/sse-client";
import {
  Cpu,
  RefreshCw,
  ExternalLink,
  Server,
  Activity,
  Zap,
  CheckCircle2,
  AlertTriangle,
  Radio,
  Clock,
  RotateCcw,
  XCircle,
  PlayCircle,
  StopCircle,
} from "lucide-react";

export interface ExtendedWorker extends WorkerSummary {
  hostname?: string;
  concurrency?: number;
  active_run_id?: string | null;
  started_at?: string;
  total_jobs_completed?: number;
}

const STALE_HEARTBEAT_THRESHOLD_SEC = 180;

const INITIAL_WORKERS: ExtendedWorker[] = [
  {
    id: "wrk_01",
    name: "worker-playwright-01",
    hostname: "node-infra-01.internal",
    status: "busy",
    current_job_id: "run_88921",
    active_run_id: "run_88921",
    last_heartbeat_at: new Date(Date.now() - 1000 * 8).toISOString(),
    started_at: "2026-08-25T00:00:00Z",
    total_jobs_completed: 48,
    concurrency: 1,
    metadata: {
      python_version: "3.12.4",
      playwright_version: "1.49.1",
      chromium_version: "131.0.6778.33",
      os: "Linux 6.6.137-amd64",
      memory_usage_mb: 284.5,
      cpu_cores: 4,
      container_id: "docker-playwright-prod-01",
    },
  },
  {
    id: "wrk_02",
    name: "worker-playwright-02",
    hostname: "node-infra-02.internal",
    status: "standby",
    current_job_id: null,
    active_run_id: null,
    last_heartbeat_at: new Date(Date.now() - 1000 * 12).toISOString(),
    started_at: "2026-08-25T00:00:00Z",
    total_jobs_completed: 32,
    concurrency: 1,
    metadata: {
      python_version: "3.12.4",
      playwright_version: "1.49.1",
      chromium_version: "131.0.6778.33",
      os: "Linux 6.6.137-amd64",
      memory_usage_mb: 210.2,
      cpu_cores: 4,
      container_id: "docker-playwright-prod-02",
    },
  },
  {
    id: "wrk_03",
    name: "worker-playwright-03",
    hostname: "node-infra-03.internal",
    status: "standby",
    current_job_id: null,
    active_run_id: null,
    last_heartbeat_at: new Date(Date.now() - 1000 * 6).toISOString(),
    started_at: "2026-08-25T00:00:00Z",
    total_jobs_completed: 41,
    concurrency: 1,
    metadata: {
      python_version: "3.12.4",
      playwright_version: "1.49.1",
      chromium_version: "131.0.6778.33",
      os: "Linux 6.6.137-amd64",
      memory_usage_mb: 195.8,
      cpu_cores: 4,
      container_id: "docker-playwright-prod-03",
    },
  },
  {
    id: "wrk_04",
    name: "worker-playwright-04",
    hostname: "node-infra-04.internal",
    status: "offline",
    current_job_id: null,
    active_run_id: null,
    last_heartbeat_at: new Date(Date.now() - 1000 * 320).toISOString(),
    started_at: "2026-08-24T12:00:00Z",
    total_jobs_completed: 19,
    concurrency: 1,
    metadata: {
      python_version: "3.12.4",
      playwright_version: "1.49.1",
      chromium_version: "131.0.6778.33",
      os: "Linux 6.6.137-amd64",
      memory_usage_mb: 0,
      cpu_cores: 4,
      container_id: "docker-playwright-prod-04",
    },
  },
];

export default function WorkersFleetPage() {
  const [workers, setWorkers] = useState<ExtendedWorker[]>(INITIAL_WORKERS);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedStatuses, setSelectedStatuses] = useState<Set<string>>(new Set());
  const [isLoading, setIsLoading] = useState(false);
  const [isRestarting, setIsRestarting] = useState(false);
  const [lastRefreshedAt, setLastRefreshedAt] = useState<Date>(new Date());

  const { isConnected } = useSSE({
    url: process.env.NEXT_PUBLIC_SSE_URL || "/api/v1/events",
  });

  const loadWorkers = useCallback(async () => {
    setIsLoading(true);
    try {
      const data = await api.getWorkers();
      if (data && Array.isArray(data) && data.length > 0) {
        setWorkers(data as ExtendedWorker[]);
      }
    } catch {
      // Keep existing data on offline fallback
    } finally {
      setIsLoading(false);
      setLastRefreshedAt(new Date());
    }
  }, []);

  useEffect(() => {
    loadWorkers();
    const timer = setInterval(loadWorkers, 10000);
    return () => clearInterval(timer);
  }, [loadWorkers]);

  const handleRestartFleet = async () => {
    setIsRestarting(true);
    try {
      await api.post("/workers/restart-standby");
    } catch {
      // Prototype fallback
    } finally {
      setTimeout(() => {
        setIsRestarting(false);
        loadWorkers();
      }, 1000);
    }
  };

  const getHeartbeatDiffSec = (heartbeatDate: string) => {
    return Math.floor((Date.now() - new Date(heartbeatDate).getTime()) / 1000);
  };

  const metrics = useMemo(() => {
    const total = workers.length;
    const standby = workers.filter(
      (w) => w.status === "standby" && getHeartbeatDiffSec(w.last_heartbeat_at) <= STALE_HEARTBEAT_THRESHOLD_SEC
    ).length;
    const busy = workers.filter(
      (w) => w.status === "busy" && getHeartbeatDiffSec(w.last_heartbeat_at) <= STALE_HEARTBEAT_THRESHOLD_SEC
    ).length;
    const starting = workers.filter((w) => w.status === "starting").length;
    const stopping = workers.filter((w) => w.status === "stopping").length;
    const staleOrOffline = workers.filter(
      (w) => w.status === "offline" || w.status === "error" || getHeartbeatDiffSec(w.last_heartbeat_at) > STALE_HEARTBEAT_THRESHOLD_SEC
    ).length;

    return { total, standby, busy, starting, stopping, staleOrOffline };
  }, [workers]);

  const statusFilterOptions: DataTableFacetedFilterOption[] = useMemo(() => [
    { label: "Standby", value: "standby", icon: CheckCircle2, count: metrics.standby },
    { label: "Busy", value: "busy", icon: Activity, count: metrics.busy },
    { label: "Starting", value: "starting", icon: PlayCircle, count: metrics.starting },
    { label: "Stopping", value: "stopping", icon: StopCircle, count: metrics.stopping },
    { label: "Offline / Stale", value: "offline", icon: AlertTriangle, count: metrics.staleOrOffline },
    { label: "Error", value: "error", icon: XCircle, count: workers.filter((w) => w.status === "error").length },
  ], [metrics, workers]);

  const filteredWorkers = useMemo(() => {
    return workers.filter((w) => {
      const term = searchTerm.toLowerCase();
      const matchesSearch =
        w.name.toLowerCase().includes(term) ||
        w.id.toLowerCase().includes(term) ||
        (w.hostname && w.hostname.toLowerCase().includes(term)) ||
        (w.current_job_id && w.current_job_id.toLowerCase().includes(term));

      if (!matchesSearch) return false;

      if (selectedStatuses.size > 0) {
        const diffSec = getHeartbeatDiffSec(w.last_heartbeat_at);
        const effectiveStatus = (diffSec > STALE_HEARTBEAT_THRESHOLD_SEC || w.status === "offline") ? "offline" : w.status;
        if (!selectedStatuses.has(effectiveStatus) && !selectedStatuses.has(w.status)) {
          return false;
        }
      }

      return true;
    });
  }, [workers, searchTerm, selectedStatuses]);

  const isFiltered = searchTerm.length > 0 || selectedStatuses.size > 0;

  const handleResetFilters = () => {
    setSearchTerm("");
    setSelectedStatuses(new Set());
  };

  const getWorkerBadge = (status: WorkerSummary["status"], lastHeartbeat: string) => {
    const diffSec = getHeartbeatDiffSec(lastHeartbeat);
    if (diffSec > STALE_HEARTBEAT_THRESHOLD_SEC || status === "offline") {
      return (
        <span className="inline-flex items-center gap-1.5 rounded-sm bg-rose-500/10 px-2 py-0.5 text-[11px] font-mono font-semibold text-rose-400 border border-rose-500/20">
          <span className="size-1.5 rounded-full bg-rose-400" />
          OFFLINE
        </span>
      );
    }

    switch (status) {
      case "busy":
        return (
          <span className="inline-flex items-center gap-1.5 rounded-sm bg-amber-500/10 px-2 py-0.5 text-[11px] font-mono font-semibold text-amber-400 border border-amber-500/20">
            <span className="size-1.5 rounded-full bg-amber-400 animate-pulse" />
            BUSY
          </span>
        );
      case "standby":
        return (
          <span className="inline-flex items-center gap-1.5 rounded-sm bg-emerald-500/10 px-2 py-0.5 text-[11px] font-mono font-semibold text-emerald-400 border border-emerald-500/20">
            <span className="size-1.5 rounded-full bg-emerald-400" />
            STANDBY
          </span>
        );
      case "starting":
        return (
          <span className="inline-flex items-center gap-1.5 rounded-sm bg-blue-500/10 px-2 py-0.5 text-[11px] font-mono font-semibold text-blue-400 border border-blue-500/20">
            <span className="size-1.5 rounded-full bg-blue-400 animate-ping" />
            STARTING
          </span>
        );
      case "stopping":
        return (
          <span className="inline-flex items-center gap-1.5 rounded-sm bg-zinc-500/10 px-2 py-0.5 text-[11px] font-mono font-semibold text-zinc-400 border border-zinc-500/20">
            STOPPING
          </span>
        );
      case "error":
        return (
          <span className="inline-flex items-center gap-1.5 rounded-sm bg-rose-500/10 px-2 py-0.5 text-[11px] font-mono font-semibold text-rose-400 border border-rose-500/20">
            <XCircle className="size-3" />
            ERROR
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center rounded-sm bg-muted px-2 py-0.5 text-[11px] font-mono text-muted-foreground border border-border">
            {(status as string)?.toUpperCase() || "UNKNOWN"}
          </span>
        );
    }
  };

  const [visibleColumns, setVisibleColumns] = useState<Record<string, boolean>>({
    node: true,
    host: true,
    status: true,
    job: true,
    heartbeat: true,
    stale: true,
    actions: true,
  });

  const tableColumns = useMemo(() => [
    {
      id: "node",
      label: "Node ID / Worker",
      isVisible: visibleColumns.node ?? true,
      toggleVisibility: (v?: boolean) => setVisibleColumns((prev) => ({ ...prev, node: v ?? !prev.node })),
    },
    {
      id: "host",
      label: "Host / Subnet",
      isVisible: visibleColumns.host ?? true,
      toggleVisibility: (v?: boolean) => setVisibleColumns((prev) => ({ ...prev, host: v ?? !prev.host })),
    },
    {
      id: "status",
      label: "Status",
      isVisible: visibleColumns.status ?? true,
      toggleVisibility: (v?: boolean) => setVisibleColumns((prev) => ({ ...prev, status: v ?? !prev.status })),
    },
    {
      id: "job",
      label: "Assigned Job",
      isVisible: visibleColumns.job ?? true,
      toggleVisibility: (v?: boolean) => setVisibleColumns((prev) => ({ ...prev, job: v ?? !prev.job })),
    },
    {
      id: "heartbeat",
      label: "Last Heartbeat",
      isVisible: visibleColumns.heartbeat ?? true,
      toggleVisibility: (v?: boolean) => setVisibleColumns((prev) => ({ ...prev, heartbeat: v ?? !prev.heartbeat })),
    },
    {
      id: "stale",
      label: "Health Indicator",
      isVisible: visibleColumns.stale ?? true,
      toggleVisibility: (v?: boolean) => setVisibleColumns((prev) => ({ ...prev, stale: v ?? !prev.stale })),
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
          {/* Cockpit Page Header */}
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between border-b border-border/80 pb-4">
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl font-bold tracking-tight text-foreground font-mono flex items-center gap-2">
                  <Cpu className="size-5 text-primary" />
                  Fleet Telemetry & Worker Fleet
                </h1>
                <Badge variant="outline" className="font-mono text-xs">
                  {metrics.total} Nodes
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
                  <span>{isConnected ? "SSE LIVE TELEMETRY" : "POLLING (10s)"}</span>
                </div>
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                Autonomous Playwright runner nodes executing async automation jobs queued via Redis. Single concurrent task isolation.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={handleRestartFleet}
                disabled={isRestarting}
                className="h-8 text-xs font-mono gap-1.5 shadow-xs cursor-pointer"
              >
                <RotateCcw className={cn("size-3.5", isRestarting && "animate-spin")} />
                Restart Standby
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={loadWorkers}
                disabled={isLoading}
                className="h-8 text-xs font-mono gap-1.5 shadow-xs cursor-pointer"
              >
                <RefreshCw className={cn("size-3.5", isLoading && "animate-spin")} />
                Refresh Nodes
              </Button>
            </div>
          </div>

          {/* Summary Metric Cards with MetricCard */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <MetricCard
              title="Total Fleet Size"
              value={metrics.total}
              description="ARQ cluster worker instances"
              icon={Server}
              variant="default"
              subValue="Nodes"
            />
            <MetricCard
              title="Standby (Idle)"
              value={metrics.standby}
              subValue={`${Math.round((metrics.standby / (metrics.total || 1)) * 100)}%`}
              description="Ready for immediate dispatch"
              icon={CheckCircle2}
              variant="success"
              delta={{
                value: `${metrics.standby} idle`,
                trend: "up",
                label: "ready",
              }}
            />
            <MetricCard
              title="Busy (Executing)"
              value={metrics.busy}
              description="Active Playwright browser runs"
              icon={Activity}
              variant={metrics.busy > 0 ? "warning" : "default"}
              badge={
                metrics.busy > 0 ? (
                  <span className="inline-flex items-center gap-1 text-[11px] font-mono text-amber-400 bg-amber-500/10 px-1.5 py-0.5 rounded border border-amber-500/20">
                    <span className="size-1.5 rounded-full bg-amber-400 animate-pulse" />
                    RUNNING
                  </span>
                ) : undefined
              }
            />
            <MetricCard
              title="Offline / Stale"
              value={metrics.staleOrOffline}
              description={`Heartbeat > ${STALE_HEARTBEAT_THRESHOLD_SEC}s threshold`}
              icon={AlertTriangle}
              variant={metrics.staleOrOffline > 0 ? "destructive" : "default"}
              subValue="180s Limit"
            />
          </div>

          {/* DataTable Toolbar with Search and Faceted Filters */}
          <Card className="glass-panel border-border/80 p-3.5">
            <DataTableToolbar
              searchValue={searchTerm}
              onSearchChange={setSearchTerm}
              searchPlaceholder="Filter node ID, worker name, host..."
              isFiltered={isFiltered}
              onReset={handleResetFilters}
              columns={tableColumns}
            >
              <DataTableFacetedFilter
                title="Node Status"
                options={statusFilterOptions}
                selectedValues={selectedStatuses}
                onSelect={setSelectedStatuses}
              />
            </DataTableToolbar>
          </Card>

          {/* Worker Table */}
          <Card className="glass-panel border-border/80">
            <CardHeader className="py-3 px-4 border-b border-border/80 flex flex-row items-center justify-between">
              <div>
                <CardTitle className="text-sm font-semibold font-mono flex items-center gap-2">
                  <Server className="size-4 text-primary" />
                  Cluster Nodes
                </CardTitle>
                <CardDescription className="text-xs">
                  Heartbeat cadence: ~15s. Reconciliation threshold: 180s.
                </CardDescription>
              </div>
              <span className="text-[11px] font-mono text-muted-foreground">
                Last check: {lastRefreshedAt.toLocaleTimeString()}
              </span>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/40 border-b border-border/70">
                    {visibleColumns.node && <TableHead className="font-mono text-[11px] font-bold w-[220px]">Node ID / Worker Name</TableHead>}
                    {visibleColumns.host && <TableHead className="font-mono text-[11px] font-bold">Host / Subnet</TableHead>}
                    {visibleColumns.status && <TableHead className="font-mono text-[11px] font-bold">Status</TableHead>}
                    {visibleColumns.job && <TableHead className="font-mono text-[11px] font-bold">Current Assigned Job</TableHead>}
                    {visibleColumns.heartbeat && <TableHead className="font-mono text-[11px] font-bold">Last Heartbeat</TableHead>}
                    {visibleColumns.stale && <TableHead className="font-mono text-[11px] font-bold text-center">Stale Indicator</TableHead>}
                    {visibleColumns.actions && <TableHead className="text-right font-mono text-[11px] font-bold w-[90px]">Actions</TableHead>}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredWorkers.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={7} className="text-center py-12 text-muted-foreground font-mono text-xs">
                        No worker nodes matching current search and status filters.
                      </TableCell>
                    </TableRow>
                  ) : (
                    filteredWorkers.map((w) => {
                      const diffSec = getHeartbeatDiffSec(w.last_heartbeat_at);
                      const isStale = diffSec > STALE_HEARTBEAT_THRESHOLD_SEC;
                      const activeJob = w.current_job_id || w.active_run_id;

                      return (
                        <TableRow key={w.id} className="hover:bg-muted/30 border-b border-border/40">
                          {visibleColumns.node && (
                            <TableCell className="py-2.5">
                              <div className="flex flex-col">
                                <span className="font-mono text-xs font-bold text-foreground flex items-center gap-1.5">
                                  <Server className="size-3.5 text-primary shrink-0" />
                                  <Link href={`/workers/${w.id}`} className="hover:underline">
                                    {w.name}
                                  </Link>
                                </span>
                                <span className="font-mono text-[10px] text-muted-foreground flex items-center gap-1 mt-0.5">
                                  {w.id}
                                  <CopyButton text={w.id} iconOnly tooltipText="Copy Worker ID" className="size-3.5" />
                                </span>
                              </div>
                            </TableCell>
                          )}
                          {visibleColumns.host && (
                            <TableCell className="font-mono text-xs text-muted-foreground py-2.5">
                              {w.hostname || "local-docker-cluster"}
                            </TableCell>
                          )}
                          {visibleColumns.status && (
                            <TableCell className="py-2.5">
                              {getWorkerBadge(w.status, w.last_heartbeat_at)}
                            </TableCell>
                          )}
                          {visibleColumns.job && (
                            <TableCell className="py-2.5">
                              {activeJob ? (
                                <Link
                                  href={`/runs/${activeJob}`}
                                  className="inline-flex items-center gap-1.5 font-mono text-xs text-cyan-400 hover:text-cyan-300 hover:underline"
                                >
                                  <Zap className="size-3 text-amber-400" />
                                  {activeJob}
                                </Link>
                              ) : (
                                <span className="font-mono text-xs text-muted-foreground">None (Idle)</span>
                              )}
                            </TableCell>
                          )}
                          {visibleColumns.heartbeat && (
                            <TableCell className="py-2.5">
                              <div className="flex flex-col">
                                <span className="font-mono text-xs text-foreground">
                                  {formatRelativeTime(w.last_heartbeat_at)}
                                </span>
                                <span className="font-mono text-[10px] text-muted-foreground">
                                  {formatDate(w.last_heartbeat_at)}
                                </span>
                              </div>
                            </TableCell>
                          )}
                          {visibleColumns.stale && (
                            <TableCell className="text-center py-2.5">
                              {isStale ? (
                                <span className="inline-flex items-center gap-1 text-[10px] font-mono text-rose-400 bg-rose-500/10 px-1.5 py-0.5 rounded-xs border border-rose-500/20" title={`Heartbeat lagged by ${diffSec}s`}>
                                  <AlertTriangle className="size-3" />
                                  &gt;180s Stale
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 text-[10px] font-mono text-emerald-400 bg-emerald-500/10 px-1.5 py-0.5 rounded-xs border border-emerald-500/20">
                                  <Clock className="size-3" />
                                  Healthy ({diffSec}s)
                                </span>
                              )}
                            </TableCell>
                          )}
                          {visibleColumns.actions && (
                            <TableCell className="text-right py-2.5">
                              <Button
                                variant="outline"
                                size="xs"
                                render={<Link href={`/workers/${w.id}`} />}
                                className="h-6 font-mono text-[11px] gap-1 cursor-pointer"
                              >
                                <ExternalLink className="size-3" /> View
                              </Button>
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
