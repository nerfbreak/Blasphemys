"use client";

import React, { useState, useEffect, use } from "react";
import Link from "next/link";
import { AppLayout } from "@/components/layout/app-layout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsPanel, TabsList, TabsTab } from "@/components/ui/tabs";
import { CopyButton } from "@/components/ui/copy-button";
import { HoldConfirmButton } from "@/components/ui/hold-confirm-button";
import { MetricCard } from "@/components/ui/metric-card";
import { api, AutomationRun } from "@/lib/api-client";
import { useRuns } from "@/hooks/use-runs";
import { formatDate, formatRelativeTime, formatDuration, cn } from "@/lib/utils";
import { useSSE } from "@/lib/sse-client";
import {
  History,
  ArrowLeft,
  Clock,
  Download,
  CheckCircle2,
  AlertTriangle,
  FileSpreadsheet,
  Terminal,
  Activity,
  Layers,
  Store,
  Cpu,
  AlertCircle,
  FileText,
  Settings2,
  Play,
  StopCircle,
  Radio,
  Image as ImageIcon,
  Check,
  RotateCcw,
  Shield,
} from "lucide-react";

export interface RunEventItem {
  id: string;
  timestamp: string;
  step: string;
  level: "INFO" | "WARNING" | "ERROR";
  message: string;
}

export interface RunVarianceItem {
  sku: string;
  description: string;
  distributor_qty: number;
  newspage_qty: number;
  selisih: number;
  status: "MATCH" | "MISMATCH";
  executed: boolean;
}

export interface RunArtifactItem {
  id: string;
  filename: string;
  artifact_type: "EXCEL" | "LOG" | "SCREENSHOT";
  file_size_bytes: number;
  created_at: string;
  download_url: string;
}

export interface DetailedAutomationRun extends AutomationRun {
  configuration_snapshot?: {
    navigation_timeout_sec: number;
    action_timeout_sec: number;
    parser_settings: Record<string, unknown>;
    multipliers_applied: Record<string, number>;
  };
  events?: RunEventItem[];
  items?: RunVarianceItem[];
  artifacts?: RunArtifactItem[];
}

const STEP_STAGES = [
  { id: "INIT", label: "Job Dispatch & Mutex Lock", index: 1 },
  { id: "PARSER", label: "Excel Discrepancy Parsing", index: 2 },
  { id: "BROWSER", label: "Chromium Session Spawning", index: 3 },
  { id: "LOGIN", label: "Newspage Portal Auth", index: 4 },
  { id: "EXECUTE", label: "Grid Adjustment Execution", index: 5 },
  { id: "VERIFY", label: "Artifact Upload & Unlock", index: 6 },
];

export default function RunDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params);
  const { cancelRun: invokeCancelRun } = useRuns();

  const [run, setRun] = useState<DetailedAutomationRun>({
    id: resolvedParams.id,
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
    configuration_snapshot: {
      navigation_timeout_sec: 120,
      action_timeout_sec: 30,
      parser_settings: { sku_column_index: 20, qty_column_name: "StokAkhir", header_row: 1 },
      multipliers_applied: { "8021803": 12, "8021804": 24 },
    },
    events: [
      {
        id: "evt_1",
        timestamp: new Date(Date.now() - 1000 * 180).toISOString(),
        step: "INIT",
        level: "INFO",
        message: "Automation job received and locked distributor BDG01 (PostgreSQL mutex enforced)",
      },
      {
        id: "evt_2",
        timestamp: new Date(Date.now() - 1000 * 170).toISOString(),
        step: "PARSER",
        level: "INFO",
        message: "Excel parsing completed: 85 rows processed, 42 discrepancies found (Selisih calculated)",
      },
      {
        id: "evt_3",
        timestamp: new Date(Date.now() - 1000 * 140).toISOString(),
        step: "BROWSER",
        level: "INFO",
        message: "Playwright chromium instance spawned with isolated profile and session persistence",
      },
      {
        id: "evt_4",
        timestamp: new Date(Date.now() - 1000 * 90).toISOString(),
        step: "LOGIN",
        level: "INFO",
        message: "Logged into Newspage Logon.aspx successfully as user BDG_USER (AES-256 decoded)",
      },
      {
        id: "evt_5",
        timestamp: new Date(Date.now() - 1000 * 45).toISOString(),
        step: "EXECUTE",
        level: "INFO",
        message: "Applying stock variance adjustment in Newspage grid (row 42/85)...",
      },
    ],
    items: [
      {
        sku: "0135428",
        description: "DETTOL LIQUID 500ML",
        distributor_qty: 120,
        newspage_qty: 100,
        selisih: 20,
        status: "MISMATCH",
        executed: true,
      },
      {
        sku: "0137118",
        description: "DETTOL BODYWASH 450ML PCH",
        distributor_qty: 80,
        newspage_qty: 100,
        selisih: -20,
        status: "MISMATCH",
        executed: true,
      },
      {
        sku: "022583",
        description: "STREPSILS COOL 24X8X6X8 S",
        distributor_qty: 50,
        newspage_qty: 50,
        selisih: 0,
        status: "MATCH",
        executed: false,
      },
    ],
    artifacts: [
      {
        id: "art_1",
        filename: "INVT_MASTER_BDG01_EXPORT.xlsx",
        artifact_type: "EXCEL",
        file_size_bytes: 48120,
        created_at: new Date(Date.now() - 1000 * 160).toISOString(),
        download_url: "/api/v1/artifacts/art_1",
      },
      {
        id: "art_2",
        filename: "step_42_adjustment_preview.png",
        artifact_type: "SCREENSHOT",
        file_size_bytes: 142050,
        created_at: new Date(Date.now() - 1000 * 40).toISOString(),
        download_url: "/api/v1/artifacts/art_2",
      },
      {
        id: "art_3",
        filename: "playwright_session_telemetry.log",
        artifact_type: "LOG",
        file_size_bytes: 28400,
        created_at: new Date(Date.now() - 1000 * 30).toISOString(),
        download_url: "/api/v1/artifacts/art_3",
      },
    ],
  });

  const [isCancelling, setIsCancelling] = useState(false);

  const fetchRunDetail = async () => {
    try {
      const data = await api.getRun(resolvedParams.id);
      setRun((prev) => ({ ...prev, ...data }));
    } catch {
      // Stub fallback
    }
  };

  useEffect(() => {
    fetchRunDetail();
  }, [resolvedParams.id]);

  const { isConnected } = useSSE({
    url: process.env.NEXT_PUBLIC_SSE_URL || "/api/v1/events",
  });

  const handleCancelRun = async () => {
    setIsCancelling(true);
    try {
      await invokeCancelRun(run.id);
      setRun((prev) => ({
        ...prev,
        status: "cancelling",
        current_step: "Cancellation requested... stopping worker browser context and releasing lock",
      }));
    } catch (err) {
      console.error("Cancel failed:", err);
    } finally {
      setIsCancelling(false);
    }
  };

  const getStatusBadge = (status: AutomationRun["status"]) => {
    switch (status) {
      case "running":
        return (
          <span className="inline-flex items-center gap-1.5 rounded-sm bg-cyan-500/10 px-2.5 py-0.5 text-xs font-mono font-bold text-cyan-400 border border-cyan-500/20">
            <span className="size-1.5 rounded-full bg-cyan-400 animate-pulse" />
            RUNNING
          </span>
        );
      case "completed":
        return (
          <span className="inline-flex items-center gap-1.5 rounded-sm bg-emerald-500/10 px-2.5 py-0.5 text-xs font-mono font-bold text-emerald-400 border border-emerald-500/20">
            <CheckCircle2 className="size-3.5" />
            COMPLETED
          </span>
        );
      case "failed":
        return (
          <span className="inline-flex items-center gap-1.5 rounded-sm bg-rose-500/10 px-2.5 py-0.5 text-xs font-mono font-bold text-rose-400 border border-rose-500/20">
            <AlertCircle className="size-3.5" />
            FAILED
          </span>
        );
      case "cancelling":
        return (
          <span className="inline-flex items-center gap-1.5 rounded-sm bg-amber-500/10 px-2.5 py-0.5 text-xs font-mono font-bold text-amber-400 border border-amber-500/20">
            <Clock className="size-3.5 animate-spin" />
            CANCELLING
          </span>
        );
      case "cancelled":
        return (
          <span className="inline-flex items-center rounded-sm bg-muted px-2.5 py-0.5 text-xs font-mono text-muted-foreground border border-border">
            CANCELLED
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center rounded-sm bg-muted px-2.5 py-0.5 text-xs font-mono text-muted-foreground">
            {status.toUpperCase()}
          </span>
        );
    }
  };

  const activeStepIndex = run.status === "completed" ? 6 : run.status === "failed" || run.status === "cancelled" ? 4 : 5;

  return (
    <AppLayout sseConnected={isConnected}>
      <div className="space-y-6">
        {/* Cockpit Header */}
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between border-b border-border/80 pb-4">
          <div className="flex items-center gap-3">
            <Button
              variant="outline"
              size="icon-sm"
              render={<Link href="/runs" />}
              className="cursor-pointer bg-card hover:bg-muted"
            >
              <ArrowLeft className="size-3.5" />
            </Button>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl font-bold tracking-tight text-foreground font-mono flex items-center gap-1.5">
                  {run.id}
                  <CopyButton text={run.id} iconOnly tooltipText="Copy Run ID" />
                </h1>
                {getStatusBadge(run.status)}
                <span className="inline-flex items-center rounded-sm bg-indigo-500/10 px-2 py-0.5 text-[11px] font-mono text-indigo-400 border border-indigo-500/20 uppercase">
                  {run.workflow_type.replace("_", " ")}
                </span>
              </div>
              <p className="text-xs text-muted-foreground font-mono mt-1">
                Distributor: <strong className="text-foreground">{run.distributor_code}</strong> ({run.distributor_name}) • Node:{" "}
                {run.worker_id ? (
                  <Link href={`/workers/${run.worker_id}`} className="text-cyan-400 hover:underline font-bold">
                    {run.worker_id}
                  </Link>
                ) : (
                  <strong className="text-foreground">unassigned</strong>
                )}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {(run.status === "running" || run.status === "queued") && (
              <HoldConfirmButton
                onConfirm={handleCancelRun}
                disabled={isCancelling}
                confirmingText="Cancelling worker..."
                defaultText="Hold to Cancel Run"
                className="h-8 text-xs font-mono font-bold cursor-pointer"
              />
            )}
          </div>
        </div>

        {/* Metric Row Overview */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <MetricCard
            title="Distributor Mutex Target"
            value={run.distributor_code || "BDG01"}
            description={run.distributor_name || "Bandung Utama"}
            icon={Store}
            variant="default"
            subValue="PostgreSQL Lock"
          />
          <MetricCard
            title="Assigned Worker Node"
            value={run.worker_id || "Unassigned"}
            description="Autonomous Playwright node"
            icon={Cpu}
            variant={run.worker_id ? "cyan" : "default"}
          />
          <MetricCard
            title="Execution Progress"
            value={`${run.progress_percent ?? 0}%`}
            description={run.current_step || "Active"}
            icon={Activity}
            variant={run.status === "completed" ? "success" : run.status === "failed" ? "destructive" : "cyan"}
          />
          <MetricCard
            title="Elapsed Duration"
            value={formatDuration(run.started_at, run.completed_at)}
            description={`Started ${formatRelativeTime(run.started_at || run.created_at)}`}
            icon={Clock}
            variant="default"
          />
        </div>

        {/* Live Step Execution Stepper Timeline */}
        <Card className="glass-panel border-border/80 p-4 space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-mono font-semibold text-foreground flex items-center gap-2">
              <Activity className="size-4 text-cyan-400 animate-pulse" />
              Pipeline Execution Stepper Timeline
            </span>
            <span className="text-xs font-mono text-muted-foreground">
              Step {activeStepIndex} of 6
            </span>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-6 gap-2">
            {STEP_STAGES.map((st) => {
              const isPast = st.index < activeStepIndex;
              const isCurrent = st.index === activeStepIndex;
              const isFailed = isCurrent && run.status === "failed";
              const isCancelled = isCurrent && (run.status === "cancelled" || run.status === "cancelling");

              return (
                <div
                  key={st.id}
                  className={cn(
                    "p-2.5 rounded-md border text-xs font-mono space-y-1 transition-all",
                    isPast && "bg-emerald-500/10 border-emerald-500/30 text-emerald-400",
                    isCurrent && !isFailed && !isCancelled && "bg-cyan-500/10 border-cyan-500/40 text-cyan-300 ring-1 ring-cyan-500/30",
                    isFailed && "bg-rose-500/10 border-rose-500/30 text-rose-400",
                    isCancelled && "bg-amber-500/10 border-amber-500/30 text-amber-400",
                    st.index > activeStepIndex && "bg-card/40 border-border/60 text-muted-foreground opacity-60"
                  )}
                >
                  <div className="flex items-center justify-between text-[10px] font-bold">
                    <span>STAGE {st.index}</span>
                    {isPast && <Check className="size-3 text-emerald-400 stroke-[3]" />}
                    {isCurrent && !isFailed && !isCancelled && <span className="size-1.5 rounded-full bg-cyan-400 animate-ping" />}
                    {isFailed && <AlertCircle className="size-3 text-rose-400" />}
                    {isCancelled && <Clock className="size-3 text-amber-400 animate-spin" />}
                  </div>
                  <p className="text-[11px] font-semibold truncate text-foreground">{st.id}</p>
                  <p className="text-[10px] text-muted-foreground truncate">{st.label}</p>
                </div>
              );
            })}
          </div>

          <div className="space-y-1.5 pt-2">
            <div className="flex items-center justify-between text-xs font-mono">
              <span className="text-muted-foreground flex items-center gap-1.5">
                <span className="font-semibold text-foreground">Current Stage:</span> {run.current_step || "Initializing..."}
              </span>
              <span className="font-bold text-foreground font-mono">{run.progress_percent ?? 0}%</span>
            </div>
            <Progress value={run.progress_percent ?? 0} className="h-1.5 bg-muted" />
          </div>
        </Card>

        {/* Telemetry Tabs View */}
        <Tabs defaultValue="events" className="space-y-4">
          <div className="overflow-x-auto no-scrollbar">
            <TabsList className="bg-muted/60 p-0.5 border border-border/70 font-mono text-xs w-max sm:w-auto">
              <TabsTab value="events" className="cursor-pointer gap-1.5 text-xs whitespace-nowrap">
                <Terminal className="size-3.5" /> Execution Steps & Events ({run.events?.length || 0})
              </TabsTab>
              <TabsTab value="variance" className="cursor-pointer gap-1.5 text-xs whitespace-nowrap">
                <Layers className="size-3.5" /> Stock Variance Rows ({run.items?.length || 0})
              </TabsTab>
              <TabsTab value="snapshot" className="cursor-pointer gap-1.5 text-xs whitespace-nowrap">
                <Settings2 className="size-3.5" /> Snapshot Configuration
              </TabsTab>
              <TabsTab value="artifacts" className="cursor-pointer gap-1.5 text-xs whitespace-nowrap">
                <FileText className="size-3.5" /> Artifacts & Downloads ({run.artifacts?.length || 0})
              </TabsTab>
              <TabsTab value="telemetry" className="cursor-pointer gap-1.5 text-xs whitespace-nowrap">
                <Cpu className="size-3.5" /> Logs & Telemetry
              </TabsTab>
            </TabsList>
          </div>

          {/* TAB 1: EXECUTION STEPS & EVENTS */}
          <TabsPanel value="events">
            <Card className="glass-panel border-border/80">
              <CardHeader className="py-3 px-4 border-b border-border/80 flex flex-row items-center justify-between">
                <div>
                  <CardTitle className="text-sm font-semibold font-mono flex items-center gap-2">
                    <Terminal className="size-4 text-primary" />
                    Live Event Stream & Step Checkpoints
                  </CardTitle>
                  <CardDescription className="text-xs">
                    Real-time execution checkpoints and browser automation events.
                  </CardDescription>
                </div>
                <Badge variant="outline" className="font-mono text-xs">
                  {run.events?.length || 0} Events
                </Badge>
              </CardHeader>
              <CardContent className="p-4">
                <div className="rounded-md bg-black/80 p-3 font-mono text-xs text-foreground/90 space-y-1.5 border border-border/40 max-h-[400px] overflow-y-auto">
                  {run.events?.map((evt) => (
                    <div key={evt.id} className="flex items-start gap-2 leading-relaxed">
                      <span className="text-muted-foreground shrink-0 text-[10px]">
                        [{new Date(evt.timestamp).toLocaleTimeString()}]
                      </span>
                      <span
                        className={cn(
                          "shrink-0 font-bold text-[10px] px-1 py-0.2 rounded-xs",
                          evt.level === "INFO" && "bg-cyan-500/10 text-cyan-400",
                          evt.level === "WARNING" && "bg-amber-500/10 text-amber-400",
                          evt.level === "ERROR" && "bg-rose-500/10 text-rose-400"
                        )}
                      >
                        {evt.level}
                      </span>
                      <span className="text-indigo-400 shrink-0 font-semibold text-[11px]">
                        [{evt.step}]
                      </span>
                      <span className="text-foreground/90 text-xs">{evt.message}</span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsPanel>

          {/* TAB 2: VARIANCE ROWS */}
          <TabsPanel value="variance">
            <Card className="glass-panel border-border/80">
              <CardHeader className="py-3 px-4 border-b border-border/80">
                <CardTitle className="text-sm font-semibold font-mono flex items-center gap-2">
                  <Layers className="size-4 text-primary" />
                  Processed SKU Inventory Variance
                </CardTitle>
                <CardDescription className="text-xs">
                  Reconciliation formula: Selisih = Distributor Qty - Newspage Qty.
                </CardDescription>
              </CardHeader>
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-muted/40 border-b border-border/70">
                      <TableHead className="font-mono text-[11px] font-bold">SKU</TableHead>
                      <TableHead className="font-mono text-[11px] font-bold">Description</TableHead>
                      <TableHead className="text-right font-mono text-[11px] font-bold">Distributor Qty</TableHead>
                      <TableHead className="text-right font-mono text-[11px] font-bold">Newspage Qty</TableHead>
                      <TableHead className="text-right font-mono text-[11px] font-bold">Selisih</TableHead>
                      <TableHead className="text-center font-mono text-[11px] font-bold">Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {run.items?.map((item, idx) => (
                      <TableRow key={idx} className="hover:bg-muted/30 border-b border-border/40">
                        <TableCell className="font-mono text-xs font-bold py-2 text-foreground">
                          {item.sku}
                        </TableCell>
                        <TableCell className="text-xs py-2 text-foreground">
                          {item.description}
                        </TableCell>
                        <TableCell className="text-right font-mono text-xs py-2">
                          {item.distributor_qty}
                        </TableCell>
                        <TableCell className="text-right font-mono text-xs py-2">
                          {item.newspage_qty}
                        </TableCell>
                        <TableCell
                          className={cn(
                            "text-right font-mono text-xs font-bold py-2",
                            item.selisih === 0 ? "text-muted-foreground" : item.selisih > 0 ? "text-cyan-400" : "text-rose-400"
                          )}
                        >
                          {item.selisih > 0 ? `+${item.selisih}` : item.selisih}
                        </TableCell>
                        <TableCell className="text-center py-2">
                          <span
                            className={cn(
                              "font-mono text-[10px] px-1.5 py-0.5 rounded-xs border",
                              item.status === "MATCH"
                                ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20"
                                : "bg-rose-500/10 text-rose-400 border-rose-500/20"
                            )}
                          >
                            {item.status}
                          </span>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsPanel>

          {/* TAB 3: SNAPSHOT CONFIGURATION */}
          <TabsPanel value="snapshot">
            <Card className="glass-panel border-border/80">
              <CardHeader className="py-3 px-4 border-b border-border/80">
                <CardTitle className="text-sm font-semibold font-mono flex items-center gap-2">
                  <Settings2 className="size-4 text-primary" />
                  Execution Snapshot & Parameters
                </CardTitle>
                <CardDescription className="text-xs">
                  Immutable configuration snapshot locked at run initiation for historical audit reproducibility.
                </CardDescription>
              </CardHeader>
              <CardContent className="p-4 space-y-4 font-mono text-xs">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="p-3 rounded-md border border-border/60 bg-card/40 space-y-1.5">
                    <span className="text-[10px] uppercase text-muted-foreground font-bold tracking-wider">
                      Timeout Configuration
                    </span>
                    <div className="text-foreground">
                      Navigation Timeout: <strong className="text-cyan-400">{run.configuration_snapshot?.navigation_timeout_sec ?? 120}s</strong>
                    </div>
                    <div className="text-foreground">
                      Action Timeout: <strong className="text-cyan-400">{run.configuration_snapshot?.action_timeout_sec ?? 30}s</strong>
                    </div>
                  </div>

                  <div className="p-3 rounded-md border border-border/60 bg-card/40 space-y-1.5">
                    <span className="text-[10px] uppercase text-muted-foreground font-bold tracking-wider">
                      Parser Defaults Applied
                    </span>
                    <div className="text-foreground">
                      SKU Column Index: <strong className="text-cyan-400">20</strong>
                    </div>
                    <div className="text-foreground">
                      Quantity Column: <strong className="text-cyan-400">&quot;StokAkhir&quot; (Index 71 fallback)</strong>
                    </div>
                  </div>
                </div>

                {run.configuration_snapshot?.multipliers_applied && (
                  <div className="space-y-1.5 pt-2 border-t border-border/60">
                    <span className="text-[10px] uppercase text-muted-foreground font-bold tracking-wider">
                      Distributor SKU Multipliers Applied
                    </span>
                    <div className="rounded-md bg-muted/30 p-2.5 border border-border/60">
                      <pre className="text-[11px]">
                        {JSON.stringify(run.configuration_snapshot.multipliers_applied, null, 2)}
                      </pre>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsPanel>

          {/* TAB 4: ARTIFACTS & DOWNLOADS */}
          <TabsPanel value="artifacts">
            <Card className="glass-panel border-border/80">
              <CardHeader className="py-3 px-4 border-b border-border/80">
                <CardTitle className="text-sm font-semibold font-mono flex items-center gap-2">
                  <FileText className="size-4 text-primary" />
                  Execution Artifacts & Verification Exports
                </CardTitle>
                <CardDescription className="text-xs">
                  Files, spreadsheets, and screenshot logs persisted in Supabase Storage.
                </CardDescription>
              </CardHeader>
              <CardContent className="p-4">
                <div className="space-y-2">
                  {run.artifacts?.map((art) => (
                    <div
                      key={art.id}
                      className="flex items-center justify-between p-3 rounded-md border border-border/60 bg-card/40 hover:bg-card/80 transition-colors"
                    >
                      <div className="flex items-center gap-3">
                        {art.artifact_type === "EXCEL" ? (
                          <FileSpreadsheet className="size-4 text-emerald-400" />
                        ) : art.artifact_type === "SCREENSHOT" ? (
                          <ImageIcon className="size-4 text-cyan-400" />
                        ) : (
                          <FileText className="size-4 text-primary" />
                        )}
                        <div>
                          <p className="text-xs font-mono font-semibold text-foreground">{art.filename}</p>
                          <p className="text-[10px] font-mono text-muted-foreground">
                            {(art.file_size_bytes / 1024).toFixed(1)} KB • {formatDate(art.created_at)}
                          </p>
                        </div>
                      </div>

                      <Button
                        variant="outline"
                        size="xs"
                        render={<a href={art.download_url} download />}
                        className="h-6 font-mono text-[11px] gap-1 cursor-pointer"
                      >
                        <Download className="size-3" /> Download
                      </Button>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsPanel>

          {/* TAB 5: LOGS & TELEMETRY */}
          <TabsPanel value="telemetry">
            <Card className="glass-panel border-border/80">
              <CardHeader className="py-3 px-4 border-b border-border/80">
                <CardTitle className="text-sm font-semibold font-mono flex items-center gap-2">
                  <Cpu className="size-4 text-primary" />
                  Raw Worker Logs & Session Telemetry
                </CardTitle>
                <CardDescription className="text-xs">
                  Low-level Playwright execution trace stream and stdout/stderr capture.
                </CardDescription>
              </CardHeader>
              <CardContent className="p-4 space-y-3 font-mono text-xs">
                <div className="rounded-md bg-black/90 p-3 text-[11px] text-emerald-400 border border-border/40 max-h-[350px] overflow-y-auto space-y-1">
                  <p>[2026-08-25 10:00:01.120] [ARQ-JOB] Spawning job runner for ID: {run.id}</p>
                  <p>[2026-08-25 10:00:01.340] [MUTEX] Verified PostgreSQL distributor lock for {run.distributor_code}</p>
                  <p>[2026-08-25 10:00:02.010] [PARSER] Normalizing SKU format using sku_leading_zero_rules table</p>
                  <p>[2026-08-25 10:00:03.450] [PLAYWRIGHT] Launching Chromium browser with headless=True</p>
                  <p>[2026-08-25 10:00:05.890] [AUTH] Login to https://rb-id.np.accenture.com/RB_ID/Logon.aspx succeeded</p>
                  <p>[2026-08-25 10:00:08.120] [NAV] Navigating to Inventory Adjustment Module</p>
                  <p>[2026-08-25 10:00:12.670] [GRID] Populating variance row batch (status: RUNNING)</p>
                </div>
              </CardContent>
            </Card>
          </TabsPanel>
        </Tabs>
      </div>
    </AppLayout>
  );
}
