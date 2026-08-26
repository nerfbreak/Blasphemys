"use client";

import React, { useState, useEffect, use, useMemo } from "react";
import Link from "next/link";
import { AppLayout } from "@/components/layout/app-layout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Progress } from "@/components/ui/progress";
import { MetricCard } from "@/components/ui/metric-card";
import { CopyButton } from "@/components/ui/copy-button";
import {
  Breadcrumb,
  BreadcrumbList,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { useAuth } from "@/lib/auth-context";
import { api, AutomationRun } from "@/lib/api-client";
import { formatDate, cn } from "@/lib/utils";
import { DistributorDetail } from "../page";
import {
  Store,
  ArrowLeft,
  Edit2,
  Lock,
  Warehouse,
  Code2,
  Activity,
  UserCheck,
  CheckCircle2,
  Play,
  History,
  ShieldCheck,
  Globe,
  ExternalLink,
  RefreshCw,
  SlidersHorizontal,
} from "lucide-react";

export default function DistributorDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params);
  const { user } = useAuth();
  const isSuperuser = user?.role === "SUPERUSER";

  const [distributor, setDistributor] = useState<DistributorDetail | null>({
    id: resolvedParams.id,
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
  });
  const [runs, setRuns] = useState<AutomationRun[]>([
    {
      id: "run_88921",
      workflow_type: "inventory_adjustment",
      distributor_id: resolvedParams.id,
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
      id: "run_88840",
      workflow_type: "inventory_adjustment",
      distributor_id: resolvedParams.id,
      distributor_code: "BDG01",
      distributor_name: "Bandung Utama Distribusi",
      worker_id: "wrk_02",
      status: "completed",
      current_step: "Reconciliation verified in Newspage",
      progress_percent: 100,
      created_at: new Date(Date.now() - 1000 * 60 * 60 * 24).toISOString(),
      started_at: new Date(Date.now() - 1000 * 60 * 60 * 24 + 10000).toISOString(),
      completed_at: new Date(Date.now() - 1000 * 60 * 60 * 23.8).toISOString(),
    },
    {
      id: "run_88710",
      workflow_type: "sales_extraction",
      distributor_id: resolvedParams.id,
      distributor_code: "BDG01",
      distributor_name: "Bandung Utama Distribusi",
      worker_id: "wrk_01",
      status: "completed",
      current_step: "Extracted 1,420 sales rows successfully",
      progress_percent: 100,
      created_at: new Date(Date.now() - 1000 * 60 * 60 * 72).toISOString(),
      started_at: new Date(Date.now() - 1000 * 60 * 60 * 72 + 5000).toISOString(),
      completed_at: new Date(Date.now() - 1000 * 60 * 60 * 71.8).toISOString(),
    },
  ]);
  const [isLoading, setIsLoading] = useState(false);

  const fetchDetail = async () => {
    setIsLoading(true);
    try {
      const data = await api.get<DistributorDetail>(`/distributors/${resolvedParams.id}`);
      if (data) setDistributor(data);

      const allRuns = await api.getRuns(50);
      if (allRuns && Array.isArray(allRuns)) {
        const matchingRuns = allRuns.filter((r) => r.distributor_id === resolvedParams.id);
        if (matchingRuns.length > 0) {
          setRuns(matchingRuns);
        }
      }
    } catch {
      // use fallback defaults
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchDetail();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resolvedParams.id]);

  const isBusy = distributor?.status === "running" || distributor?.status === "cancelling";

  const runStats = useMemo(() => {
    const total = runs.length;
    const completed = runs.filter((r) => r.status === "completed").length;
    const failed = runs.filter((r) => r.status === "failed").length;
    const successRate = total > 0 ? Math.round((completed / total) * 100) : 100;
    return { total, completed, failed, successRate };
  }, [runs]);

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "running":
        return <Badge variant="info-subtle" isLoading size="sm" className="font-mono text-[10px]">Running</Badge>;
      case "completed":
        return <Badge variant="success" size="sm" className="font-mono text-[10px]">Completed</Badge>;
      case "failed":
        return <Badge variant="destructive" size="sm" className="font-mono text-[10px]">Failed</Badge>;
      case "cancelling":
        return <Badge variant="warning-subtle" isLoading size="sm" className="font-mono text-[10px]">Cancelling</Badge>;
      case "cancelled":
        return <Badge variant="secondary" size="sm" className="font-mono text-[10px]">Cancelled</Badge>;
      default:
        return <Badge variant="outline" size="sm" className="font-mono text-[10px]">{status}</Badge>;
    }
  };

  if (!distributor) {
    return (
      <AppLayout>
        <div className="p-12 text-center text-xs font-mono text-muted-foreground">
          Distributor node not found.
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout>
      <div className="max-w-5xl mx-auto space-y-6">
        {/* Breadcrumb Navigation */}
        <Breadcrumb>
          <BreadcrumbList>
            <BreadcrumbItem>
              <BreadcrumbLink render={<Link href="/distributors" />}>Distributors Fleet</BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbPage>{distributor.code} Node Overview</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>

        {/* 360 Overview Header */}
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between border-b border-border/80 pb-4">
          <div className="flex items-center gap-3">
            <Button
              variant="outline"
              size="icon-sm"
              render={<Link href="/distributors" />}
              className="size-8 cursor-pointer"
              title="Back to fleet registry"
            >
              <ArrowLeft className="size-4" />
            </Button>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl font-bold tracking-tight text-foreground font-mono flex items-center gap-2">
                  <Store className="size-5 text-primary" />
                  {distributor.name}
                </h1>
                <Badge variant="outline" className="font-mono text-xs text-primary border-primary/30 font-bold">
                  {distributor.code}
                </Badge>
                {distributor.is_active ? (
                  <Badge variant="success" size="sm" className="font-mono text-[10px]">Active Node</Badge>
                ) : (
                  <Badge variant="secondary" size="sm" className="font-mono text-[10px]">Inactive</Badge>
                )}
                {isBusy ? (
                  <Badge variant="warning-subtle" isLoading size="sm" className="font-mono text-[10px]">
                    {distributor.status === "running" ? "Concurrency Locked" : "Cancelling"}
                  </Badge>
                ) : (
                  <span className="inline-flex items-center gap-1.5 rounded-sm bg-emerald-500/10 px-2 py-0.5 text-[10px] font-mono font-semibold text-emerald-400 border border-emerald-500/20">
                    <span className="size-1.5 rounded-full bg-emerald-400" />
                    IDLE & READY
                  </span>
                )}
              </div>
              <p className="text-xs text-muted-foreground font-mono mt-1 flex items-center gap-2">
                <span>Distributor ID: <strong>{distributor.id}</strong></span>
                <CopyButton text={distributor.id} iconOnly tooltipText="Copy Node ID" className="size-3" />
                <span className="text-border">•</span>
                <span>Assigned Warehouse: <strong className="text-foreground">{distributor.warehouse}</strong></span>
              </p>
            </div>
          </div>

          {/* Quick Actions */}
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={fetchDetail}
              disabled={isLoading}
              className="h-8 text-xs font-mono gap-1.5 shadow-xs cursor-pointer"
            >
              <RefreshCw className={cn("size-3.5", isLoading && "animate-spin")} />
              Refresh
            </Button>

            {distributor.is_active && !isBusy && (
              <Button
                size="sm"
                render={<Link href={`/inventory-adjustment?distributor=${distributor.id}`} />}
                className="h-8 text-xs font-mono gap-1.5 shadow-xs cursor-pointer"
              >
                <Play className="size-3.5" />
                Launch Run
              </Button>
            )}

            {isSuperuser && (
              <Button
                variant="outline"
                size="sm"
                render={<Link href={`/distributors/${distributor.id}/edit`} />}
                className="h-8 text-xs font-mono gap-1.5 shadow-xs cursor-pointer"
              >
                <Edit2 className="size-3.5" />
                Edit Config
              </Button>
            )}
          </div>
        </div>

        {/* Top 360 Metric Cards */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <MetricCard
            title="Concurrency Mutex"
            value={isBusy ? "LOCKED" : "AVAILABLE"}
            description={
              distributor.active_run_id
                ? `Run ID: ${distributor.active_run_id.slice(0, 9)}`
                : "Eligible for next worker assignment"
            }
            icon={Activity}
            variant={isBusy ? "warning" : "success"}
          />
          <MetricCard
            title="Assigned Warehouse"
            value={distributor.warehouse}
            description="INVT_MASTER row filter target"
            icon={Warehouse}
            variant="default"
          />
          <MetricCard
            title="Automation Runs"
            value={runStats.total}
            subValue={`${runStats.successRate}% Success`}
            description={`${runStats.completed} completed, ${runStats.failed} failed`}
            icon={History}
            variant="purple"
          />
          <MetricCard
            title="Parser Mode"
            value={
              distributor.parser_override && Object.keys(distributor.parser_override).length > 0
                ? "CUSTOM"
                : "GLOBAL"
            }
            description={
              distributor.parser_override && Object.keys(distributor.parser_override).length > 0
                ? `${Object.keys(distributor.parser_override).length} override field(s)`
                : "SKU 20 / StokAkhir"
            }
            icon={SlidersHorizontal}
            variant="cyan"
          />
        </div>

        {/* Tabbed Detail Sections */}
        <Tabs defaultValue="overview" className="space-y-4">
          <TabsList variant="underline">
            <TabsTrigger value="overview">Distributor 360 Overview</TabsTrigger>
            <TabsTrigger value="history">Historical Runs ({runs.length})</TabsTrigger>
            <TabsTrigger value="parser">Parser & Excel Rules</TabsTrigger>
            <TabsTrigger value="security">Security & Portal Auth</TabsTrigger>
          </TabsList>

          {/* Tab 1: Overview */}
          <TabsContent value="overview" className="space-y-4">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <Card className="glass-panel border-border/80">
                <CardHeader className="py-3 px-4 border-b border-border/80 flex flex-row items-center justify-between">
                  <div>
                    <CardTitle className="text-sm font-semibold font-mono flex items-center gap-2">
                      <Store className="size-4 text-primary" />
                      Node Technical Profile
                    </CardTitle>
                    <CardDescription className="text-xs">
                      Primary registry metadata and operational flags.
                    </CardDescription>
                  </div>
                </CardHeader>
                <CardContent className="p-4 space-y-3 text-xs">
                  <div className="flex justify-between py-1.5 border-b border-border/50">
                    <span className="text-muted-foreground font-mono">Distributor Code:</span>
                    <span className="font-mono font-bold text-foreground">{distributor.code}</span>
                  </div>
                  <div className="flex justify-between py-1.5 border-b border-border/50">
                    <span className="text-muted-foreground font-mono">Full Legal Name:</span>
                    <span className="font-medium text-foreground">{distributor.name}</span>
                  </div>
                  <div className="flex justify-between py-1.5 border-b border-border/50">
                    <span className="text-muted-foreground font-mono">Assigned Warehouse:</span>
                    <span className="font-mono text-foreground font-semibold">{distributor.warehouse}</span>
                  </div>
                  <div className="flex justify-between py-1.5 border-b border-border/50">
                    <span className="text-muted-foreground font-mono">Operational Status:</span>
                    <span>
                      {distributor.is_active ? (
                        <Badge variant="success" size="xs" className="font-mono text-[10px]">ACTIVE</Badge>
                      ) : (
                        <Badge variant="secondary" size="xs" className="font-mono text-[10px]">INACTIVE</Badge>
                      )}
                    </span>
                  </div>
                  <div className="flex justify-between py-1.5 border-b border-border/50">
                    <span className="text-muted-foreground font-mono">PostgreSQL Concurrency Mutex:</span>
                    <span className="font-mono text-xs font-semibold">
                      {isBusy ? (
                        <span className="text-amber-400">LOCKED ({distributor.active_run_id || "busy"})</span>
                      ) : (
                        <span className="text-emerald-400">UNLOCKED (idle)</span>
                      )}
                    </span>
                  </div>
                  <div className="flex justify-between py-1.5">
                    <span className="text-muted-foreground font-mono">Registered Since:</span>
                    <span className="font-mono text-muted-foreground">{formatDate(distributor.created_at)}</span>
                  </div>
                </CardContent>
              </Card>

              <Card className="glass-panel border-border/80">
                <CardHeader className="py-3 px-4 border-b border-border/80 flex flex-row items-center justify-between">
                  <div>
                    <CardTitle className="text-sm font-semibold font-mono flex items-center gap-2">
                      <Activity className="size-4 text-primary" />
                      Live Operational Status
                    </CardTitle>
                    <CardDescription className="text-xs">
                      Real-time concurrency lock and worker dispatch status.
                    </CardDescription>
                  </div>
                </CardHeader>
                <CardContent className="p-4 space-y-3 text-xs">
                  {distributor.status === "running" && distributor.active_run_id ? (
                    <div className="rounded-md border border-amber-500/30 bg-amber-500/10 p-3 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-amber-400 font-mono flex items-center gap-1.5">
                          <Activity className="size-4 animate-pulse" />
                          Active Automation Run In Progress
                        </span>
                        <Badge variant="warning-subtle" size="sm" className="font-mono text-[10px]">Executing</Badge>
                      </div>
                      <p className="text-[11px] text-muted-foreground font-mono">
                        PostgreSQL lock active. Other operators attempting to execute this distributor will receive HTTP 409 conflict.
                      </p>
                      <div className="pt-2">
                        <Button
                          size="xs"
                          render={<Link href={`/runs/${distributor.active_run_id}`} />}
                          className="h-7 text-xs font-mono gap-1 cursor-pointer"
                        >
                          <ExternalLink className="size-3" />
                          Monitor Run {distributor.active_run_id}
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <div className="rounded-md border border-emerald-500/30 bg-emerald-500/10 p-3 space-y-2">
                      <div className="flex items-center gap-2 text-emerald-400 font-mono font-semibold">
                        <CheckCircle2 className="size-4" />
                        Node Available For Workflow Execution
                      </div>
                      <p className="text-[11px] text-muted-foreground font-mono">
                        No active Playwright sessions. Distributor can be dispatched immediately to any standby worker.
                      </p>
                      {distributor.is_active && (
                        <div className="pt-2">
                          <Button
                            size="xs"
                            render={<Link href={`/inventory-adjustment?distributor=${distributor.id}`} />}
                            className="h-7 text-xs font-mono gap-1 cursor-pointer"
                          >
                            <Play className="size-3" />
                            Start New Inventory Adjustment
                          </Button>
                        </div>
                      )}
                    </div>
                  )}

                  <div className="pt-2 text-muted-foreground font-mono text-[11px]">
                    Last updated config: <span className="text-foreground">{formatDate(distributor.updated_at)}</span>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* Tab 2: Historical Runs */}
          <TabsContent value="history">
            <Card className="glass-panel border-border/80">
              <CardHeader className="py-3 px-4 border-b border-border/80 flex flex-row items-center justify-between">
                <div>
                  <CardTitle className="text-sm font-semibold font-mono flex items-center gap-2">
                    <History className="size-4 text-primary" />
                    Automation Execution History
                  </CardTitle>
                  <CardDescription className="text-xs">
                    All historical batch runs and Playwright workflows executed for {distributor.code}.
                  </CardDescription>
                </div>
                <Badge variant="outline" className="font-mono text-xs">{runs.length} Total Runs</Badge>
              </CardHeader>
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-muted/40 border-b border-border/70">
                      <TableHead className="font-mono text-[11px] font-bold w-[120px]">Run ID</TableHead>
                      <TableHead className="font-mono text-[11px] font-bold">Workflow</TableHead>
                      <TableHead className="font-mono text-[11px] font-bold">Worker</TableHead>
                      <TableHead className="font-mono text-[11px] font-bold">Status & Step</TableHead>
                      <TableHead className="font-mono text-[11px] font-bold w-[120px]">Progress</TableHead>
                      <TableHead className="font-mono text-[11px] font-bold w-[140px]">Started At</TableHead>
                      <TableHead className="text-right font-mono text-[11px] font-bold w-[100px]">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {runs.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={7} className="text-center py-8 text-muted-foreground font-mono text-xs">
                          No historical runs recorded for this distributor.
                        </TableCell>
                      </TableRow>
                    ) : (
                      runs.map((r) => (
                        <TableRow key={r.id} className="hover:bg-muted/30 border-b border-border/40">
                          <TableCell className="py-2.5 font-mono text-xs font-bold">
                            <Link href={`/runs/${r.id}`} className="text-cyan-400 hover:underline">
                              {r.id}
                            </Link>
                          </TableCell>
                          <TableCell className="py-2.5 text-xs font-mono uppercase tracking-tight">
                            {r.workflow_type.replace("_", " ")}
                          </TableCell>
                          <TableCell className="py-2.5 font-mono text-xs text-muted-foreground">
                            {r.worker_id || "-"}
                          </TableCell>
                          <TableCell className="py-2.5">
                            <div className="flex items-center gap-2">
                              {getStatusBadge(r.status)}
                              <span className="text-xs text-muted-foreground truncate max-w-[200px]" title={r.current_step}>
                                {r.current_step || "-"}
                              </span>
                            </div>
                          </TableCell>
                          <TableCell className="py-2.5">
                            <div className="space-y-1">
                              <Progress value={r.progress_percent || 0} className="h-1.5 bg-muted" />
                              <span className="text-[10px] font-mono text-muted-foreground">
                                {r.progress_percent || 0}%
                              </span>
                            </div>
                          </TableCell>
                          <TableCell className="py-2.5 text-xs font-mono text-muted-foreground">
                            {formatDate(r.started_at || r.created_at)}
                          </TableCell>
                          <TableCell className="text-right py-2.5">
                            <Button
                              variant="ghost"
                              size="xs"
                              render={<Link href={`/runs/${r.id}`} />}
                              className="h-6 font-mono text-[11px] gap-1 cursor-pointer"
                            >
                              <ExternalLink className="size-3" />
                              View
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

          {/* Tab 3: Parser Configuration */}
          <TabsContent value="parser">
            <Card className="glass-panel border-border/80">
              <CardHeader className="py-3 px-4 border-b border-border/80 flex flex-row items-center justify-between">
                <div>
                  <CardTitle className="text-sm font-semibold font-mono flex items-center gap-2">
                    <Code2 className="size-4 text-primary" />
                    Excel Parser Profile Strategy
                  </CardTitle>
                  <CardDescription className="text-xs">
                    Column index and header heuristics applied during distributor stock workbook extraction.
                  </CardDescription>
                </div>
              </CardHeader>
              <CardContent className="p-4 space-y-4 text-xs font-mono">
                {distributor.parser_override && Object.keys(distributor.parser_override).length > 0 ? (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <Badge variant="secondary" className="font-mono text-xs">
                        Custom Override Active
                      </Badge>
                      <span className="text-[11px] text-muted-foreground font-mono">
                        Frozen into execution snapshot at run creation
                      </span>
                    </div>
                    <div className="rounded-md bg-muted/40 p-4 font-mono text-xs border border-border">
                      <pre className="overflow-x-auto text-[11px]">
                        {JSON.stringify(distributor.parser_override, null, 2)}
                      </pre>
                    </div>
                  </div>
                ) : (
                  <div className="rounded-md border border-border bg-muted/20 p-4 space-y-2 text-muted-foreground">
                    <div className="font-semibold text-foreground text-xs flex items-center gap-2">
                      <CheckCircle2 className="size-4 text-emerald-400" />
                      Operating with Locked Global Defaults
                    </div>
                    <p className="text-xs">
                      This distributor conforms to standard Accenture Newspage Excel report schema:
                    </p>
                    <ul className="list-disc list-inside space-y-1 text-[11px]">
                      <li>SKU Column: Index 20 (Zero-based column U)</li>
                      <li>Quantity Column: Preferred header &quot;StokAkhir&quot; (Fallback: Index 71)</li>
                      <li>Warehouse Filtering: Automated column matching for warehouse &apos;{distributor.warehouse}&apos;</li>
                    </ul>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Tab 4: Security */}
          <TabsContent value="security">
            <Card className="glass-panel border-border/80">
              <CardHeader className="py-3 px-4 border-b border-border/80 flex flex-row items-center justify-between">
                <div>
                  <CardTitle className="text-sm font-semibold font-mono flex items-center gap-2">
                    <ShieldCheck className="size-4 text-emerald-400" />
                    Security & Newspage Authentication Vault
                  </CardTitle>
                  <CardDescription className="text-xs">
                    Zero-trust credential storage and Playwright automation transport rules.
                  </CardDescription>
                </div>
              </CardHeader>
              <CardContent className="p-4 space-y-4 text-xs">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="rounded-md border border-border p-3 space-y-1 font-mono">
                    <span className="text-muted-foreground font-medium text-[11px]">Portal Login URL</span>
                    <div className="text-xs text-foreground flex items-center gap-1.5 mt-0.5">
                      <Globe className="size-3.5 text-muted-foreground" />
                      https://rb-id.np.accenture.com/RB_ID/Logon.aspx
                    </div>
                  </div>

                  <div className="rounded-md border border-border p-3 space-y-1 font-mono">
                    <span className="text-muted-foreground font-medium text-[11px]">Assigned Username</span>
                    <div className="text-xs text-foreground flex items-center gap-1.5 mt-0.5">
                      <UserCheck className="size-3.5 text-muted-foreground" />
                      {distributor.username}
                    </div>
                  </div>
                </div>

                <div className="rounded-md border border-emerald-500/30 bg-emerald-500/10 p-3 space-y-1.5">
                  <div className="flex items-center gap-1.5 font-mono font-semibold text-emerald-400">
                    <Lock className="size-4" />
                    AES-256-GCM Password Encryption
                  </div>
                  <p className="text-[11px] text-muted-foreground font-mono">
                    Distributor passwords are never sent in plaintext over Redis ARQ queues or displayed in browser payloads. Headless Python workers decrypt the password in-memory only during browser session creation.
                  </p>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </AppLayout>
  );
}

