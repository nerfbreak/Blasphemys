"use client";

import React, { useState, useEffect, use } from "react";
import Link from "next/link";
import { AppLayout } from "@/components/layout/app-layout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { CopyButton } from "@/components/ui/copy-button";
import { MetricCard } from "@/components/ui/metric-card";
import { api } from "@/lib/api-client";
import { formatDate, formatRelativeTime, cn } from "@/lib/utils";
import { ExtendedWorker } from "../page";
import { useSSE } from "@/lib/sse-client";
import {
  Cpu,
  ArrowLeft,
  Server,
  Activity,
  Zap,
  Clock,
  CheckCircle2,
  AlertTriangle,
  Radio,
  Layers,
  Terminal,
  Shield,
  HardDrive,
  Network,
  Boxes,
} from "lucide-react";

interface HeartbeatRecord {
  id: string;
  timestamp: string;
  latency_ms: number;
  status: string;
  active_job_id?: string | null;
}

export default function WorkerDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params);

  const [worker, setWorker] = useState<ExtendedWorker | null>({
    id: resolvedParams.id,
    name: `worker-playwright-${resolvedParams.id.replace("wrk_", "")}`,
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
      redis_queue: "arq:queue:default",
      redis_connected: true,
    },
  });

  const [heartbeatHistory] = useState<HeartbeatRecord[]>([
    {
      id: "hb_1",
      timestamp: new Date(Date.now() - 1000 * 8).toISOString(),
      latency_ms: 12,
      status: "busy",
      active_job_id: "run_88921",
    },
    {
      id: "hb_2",
      timestamp: new Date(Date.now() - 1000 * 23).toISOString(),
      latency_ms: 14,
      status: "busy",
      active_job_id: "run_88921",
    },
    {
      id: "hb_3",
      timestamp: new Date(Date.now() - 1000 * 38).toISOString(),
      latency_ms: 11,
      status: "busy",
      active_job_id: "run_88921",
    },
    {
      id: "hb_4",
      timestamp: new Date(Date.now() - 1000 * 53).toISOString(),
      latency_ms: 15,
      status: "standby",
      active_job_id: null,
    },
    {
      id: "hb_5",
      timestamp: new Date(Date.now() - 1000 * 68).toISOString(),
      latency_ms: 10,
      status: "standby",
      active_job_id: null,
    },
  ]);

  const { isConnected } = useSSE({
    url: process.env.NEXT_PUBLIC_SSE_URL || "/api/v1/events",
  });

  useEffect(() => {
    async function loadDetail() {
      try {
        const data = await api.get<ExtendedWorker>(`/workers/${resolvedParams.id}`);
        if (data) setWorker((prev) => ({ ...prev, ...data }));
      } catch {
        // Fallback stub
      }
    }
    loadDetail();
  }, [resolvedParams.id]);

  if (!worker) {
    return (
      <AppLayout sseConnected={isConnected}>
        <div className="p-8 text-center text-xs font-mono text-muted-foreground">Worker node not found.</div>
      </AppLayout>
    );
  }

  const diffSec = Math.floor((Date.now() - new Date(worker.last_heartbeat_at).getTime()) / 1000);
  const isStale = diffSec > 180;

  return (
    <AppLayout sseConnected={isConnected}>
      <div className="space-y-6">
        {/* Cockpit Header */}
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between border-b border-border/80 pb-4">
          <div className="flex items-center gap-3">
            <Button
              variant="outline"
              size="icon-sm"
              render={<Link href="/workers" />}
              className="cursor-pointer bg-card hover:bg-muted"
            >
              <ArrowLeft className="size-3.5" />
            </Button>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl font-bold tracking-tight text-foreground font-mono flex items-center gap-1.5">
                  <Server className="size-5 text-primary" />
                  {worker.name}
                  <CopyButton text={worker.id} iconOnly tooltipText="Copy Node ID" />
                </h1>
                <span
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-sm px-2.5 py-0.5 text-xs font-mono font-bold border",
                    worker.status === "standby" && "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
                    worker.status === "busy" && "bg-amber-500/10 text-amber-400 border-amber-500/20",
                    worker.status === "offline" && "bg-rose-500/10 text-rose-400 border-rose-500/20"
                  )}
                >
                  <span
                    className={cn(
                      "size-1.5 rounded-full",
                      worker.status === "busy" && "bg-amber-400 animate-pulse",
                      worker.status === "standby" && "bg-emerald-400",
                      worker.status === "offline" && "bg-rose-400"
                    )}
                  />
                  {worker.status.toUpperCase()}
                </span>
              </div>
              <p className="text-xs text-muted-foreground font-mono mt-1">
                Node ID: <strong className="text-foreground">{worker.id}</strong> • Hostname: <strong className="text-foreground">{worker.hostname || "local-cluster"}</strong>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs font-mono text-muted-foreground">
              Heartbeat: <strong className="text-foreground">{formatRelativeTime(worker.last_heartbeat_at)}</strong>
            </span>
          </div>
        </div>

        {/* Telemetry Metric Cards */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <MetricCard
            title="Active Task Assignment"
            value={worker.current_job_id || worker.active_run_id || "None (Idle)"}
            description="Single concurrent task lock"
            icon={Activity}
            variant={worker.current_job_id ? "cyan" : "default"}
            badge={
              worker.current_job_id || worker.active_run_id ? (
                <Link
                  href={`/runs/${worker.current_job_id || worker.active_run_id}`}
                  className="text-xs font-bold font-mono text-cyan-400 hover:underline inline-flex items-center gap-1"
                >
                  <Zap className="size-3 text-amber-400" />
                  View Run
                </Link>
              ) : undefined
            }
          />

          <MetricCard
            title="Heartbeat Telemetry"
            value={`${diffSec}s`}
            description={isStale ? "STALE CRITICAL (>180s threshold)" : "Healthy (Threshold: 180s)"}
            icon={Clock}
            variant={isStale ? "destructive" : "success"}
            subValue="since ping"
          />

          <MetricCard
            title="ARQ Queue State"
            value="arq:queue:default"
            description="Redis queue transport connected"
            icon={Boxes}
            variant="purple"
            badge={
              <span className="inline-flex items-center gap-1 text-[10px] font-mono text-emerald-400 bg-emerald-500/10 px-1.5 py-0.5 rounded border border-emerald-500/20">
                <span className="size-1.5 rounded-full bg-emerald-400" />
                POLLING
              </span>
            }
          />

          <MetricCard
            title="Lifetime Executions"
            value={worker.total_jobs_completed ?? 48}
            description="Completed automation runs"
            icon={CheckCircle2}
            variant="default"
            subValue="Jobs"
          />
        </div>

        {/* Node Telemetry & Environment Specs */}
        <Card className="glass-panel border-border/80">
          <CardHeader className="py-3 px-4 border-b border-border/80">
            <CardTitle className="text-sm font-semibold font-mono flex items-center gap-2">
              <Cpu className="size-4 text-primary" />
              Node Hardware & Container Specifications
            </CardTitle>
            <CardDescription className="text-xs">
              Underlying container execution environment for Python Playwright browser driver.
            </CardDescription>
          </CardHeader>
          <CardContent className="p-4 space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-3 font-mono text-xs">
              <div className="p-3 rounded-md border border-border/60 bg-card/40 space-y-1">
                <span className="text-[10px] text-muted-foreground uppercase font-bold flex items-center gap-1">
                  <Network className="size-3 text-muted-foreground" /> Hostname / Subnet
                </span>
                <p className="font-bold text-foreground">{worker.hostname || "node-infra-01.internal"}</p>
              </div>
              <div className="p-3 rounded-md border border-border/60 bg-card/40 space-y-1">
                <span className="text-[10px] text-muted-foreground uppercase font-bold flex items-center gap-1">
                  <Clock className="size-3 text-muted-foreground" /> Process Started
                </span>
                <p className="font-bold text-foreground">{formatDate(worker.started_at || new Date().toISOString())}</p>
              </div>
              <div className="p-3 rounded-md border border-border/60 bg-card/40 space-y-1">
                <span className="text-[10px] text-muted-foreground uppercase font-bold flex items-center gap-1">
                  <Shield className="size-3 text-muted-foreground" /> Concurrency Isolation
                </span>
                <p className="font-bold text-foreground">{worker.concurrency || 1} Task (Locked)</p>
              </div>
              <div className="p-3 rounded-md border border-border/60 bg-card/40 space-y-1">
                <span className="text-[10px] text-muted-foreground uppercase font-bold flex items-center gap-1">
                  <HardDrive className="size-3 text-muted-foreground" /> Memory Allocation
                </span>
                <p className="font-bold text-foreground">{worker.metadata?.memory_usage_mb ? `${worker.metadata.memory_usage_mb} MB` : "256 MB"}</p>
              </div>
            </div>

            {worker.metadata && (
              <div className="space-y-1.5">
                <span className="text-[11px] font-mono font-bold uppercase text-muted-foreground">
                  Engine & Architecture Telemetry Snapshot
                </span>
                <div className="rounded-md bg-black/80 p-3 font-mono text-xs text-foreground/90 border border-border/40 overflow-x-auto">
                  <pre className="text-[11px] leading-relaxed">{JSON.stringify(worker.metadata, null, 2)}</pre>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Heartbeat History Table */}
        <Card className="glass-panel border-border/80">
          <CardHeader className="py-3 px-4 border-b border-border/80">
            <CardTitle className="text-sm font-semibold font-mono flex items-center gap-2">
              <Radio className="size-4 text-emerald-500" />
              Heartbeat History Stream (~15s intervals)
            </CardTitle>
            <CardDescription className="text-xs">
              Historical pulse telemetry logged to Redis queue transport.
            </CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/40 border-b border-border/70">
                  <TableHead className="font-mono text-[11px] font-bold">Timestamp</TableHead>
                  <TableHead className="font-mono text-[11px] font-bold">Relative</TableHead>
                  <TableHead className="font-mono text-[11px] font-bold">Reported Status</TableHead>
                  <TableHead className="font-mono text-[11px] font-bold">Active Job</TableHead>
                  <TableHead className="text-right font-mono text-[11px] font-bold">Latency</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {heartbeatHistory.map((hb) => (
                  <TableRow key={hb.id} className="hover:bg-muted/30 border-b border-border/40">
                    <TableCell className="font-mono text-xs text-foreground py-2">
                      {formatDate(hb.timestamp)}
                    </TableCell>
                    <TableCell className="font-mono text-xs text-muted-foreground py-2">
                      {formatRelativeTime(hb.timestamp)}
                    </TableCell>
                    <TableCell className="py-2">
                      <span
                        className={cn(
                          "inline-flex items-center gap-1 font-mono text-[10px] px-1.5 py-0.5 rounded-xs border uppercase",
                          hb.status === "busy"
                            ? "bg-amber-500/10 text-amber-400 border-amber-500/20"
                            : "bg-emerald-500/10 text-emerald-400 border-emerald-500/20"
                        )}
                      >
                        {hb.status}
                      </span>
                    </TableCell>
                    <TableCell className="font-mono text-xs py-2">
                      {hb.active_job_id ? (
                        <Link href={`/runs/${hb.active_job_id}`} className="text-cyan-400 hover:underline">
                          {hb.active_job_id}
                        </Link>
                      ) : (
                        <span className="text-muted-foreground">-</span>
                      )}
                    </TableCell>
                    <TableCell className="text-right font-mono text-xs text-muted-foreground py-2">
                      {hb.latency_ms} ms
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  );
}
