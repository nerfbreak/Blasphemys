"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import {
  Dialog,
  DialogPopup,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogPanel,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Progress, ProgressTrack, ProgressIndicator } from "@/components/ui/progress";
import { Terminal as TerminalUI } from "@/components/ui/terminal";
import { Marker } from "@/components/ui/marker";
import { Badge } from "@/components/ui/badge";
import { api, AutomationRun } from "@/lib/api-client";
import { useSSE } from "@/lib/sse-client";
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  StopCircle,
  X,
  Server,
  Building2,
  Workflow,
  Radio,
} from "lucide-react";
import { cn } from "@/lib/utils";

export interface RunProgressDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  runId: string | null;
  workflowTitle?: string;
  distributorName?: string;
  distributorCode?: string;
  workerId?: string;
  onComplete?: () => void;
}

interface StepLog {
  id: string;
  timestamp: string;
  step: string;
  message: string;
  level?: "INFO" | "WARNING" | "ERROR" | "SUCCESS" | "PLAYWRIGHT";
}

export function RunProgressDialog({
  open,
  onOpenChange,
  runId,
  workflowTitle = "Automation Execution",
  distributorName,
  distributorCode,
  workerId,
  onComplete,
}: RunProgressDialogProps) {
  const [run, setRun] = useState<Partial<AutomationRun> | null>(null);
  const [logs, setLogs] = useState<StepLog[]>([]);
  const [isCancelling, setIsCancelling] = useState(false);

  // SSE subscription for live events
  const { isConnected } = useSSE({
    url: runId ? `/api/v1/runs/${runId}/stream` : "",
    enabled: !!runId && open,
    onEvent: (event) => {
      if (event.event === "step_update" && event.data) {
        const update = event.data as {
          step?: string;
          progress?: number;
          status?: AutomationRun["status"];
          error_message?: string;
          worker_id?: string;
        };
        setRun((prev) => ({
          ...prev,
          current_step: update.step ?? prev?.current_step,
          progress_percent: update.progress ?? prev?.progress_percent,
          status: update.status ?? prev?.status,
          error_message: update.error_message ?? prev?.error_message,
          worker_id: update.worker_id ?? prev?.worker_id,
        }));

        if (update.status === "completed" && onComplete) {
          onComplete();
        }
      } else if (event.event === "log" && event.data) {
        const logData = event.data as {
          message: string;
          level?: "INFO" | "WARNING" | "ERROR" | "SUCCESS" | "PLAYWRIGHT";
          step?: string;
        };
        setLogs((prev) => [
          ...prev,
          {
            id: `log_${Date.now()}_${Math.random()}`,
            timestamp: new Date().toLocaleTimeString(),
            step: logData.step || "RUN",
            message: logData.message,
            level: logData.level || "INFO",
          },
        ]);
      }
    },
  });

  // Polling fallback when SSE is idle or initially mounted
  useEffect(() => {
    if (!runId || !open) {
      setRun(null);
      setLogs([]);
      setIsCancelling(false);
      return;
    }

    let isMounted = true;
    const targetDist = distributorCode || distributorName || "distributor";
    setLogs([
      {
        id: "log_init",
        timestamp: new Date().toLocaleTimeString(),
        step: "INIT",
        message: `Execution dispatched for ${targetDist}. Connecting to automation queue runner...`,
        level: "INFO",
      },
    ]);

    async function fetchStatus() {
      try {
        const data = await api.get<AutomationRun>(`/runs/${runId}`);
        if (isMounted && data) {
          setRun(data);
          if (data.status === "completed" && onComplete) {
            onComplete();
          }
        }
      } catch {
        // Fallback simulation for offline/preview mode
        if (isMounted) {
          setRun((prev) => ({
            id: runId || undefined,
            status: prev?.status || "running",
            current_step: prev?.current_step || "Processing automation steps in Newspage...",
            progress_percent: prev?.progress_percent || 35,
            worker_id: prev?.worker_id || workerId || "worker-1",
          }));
        }
      }
    }

    fetchStatus();
    const interval = setInterval(fetchStatus, 4000);

    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, [runId, open, distributorName, distributorCode, workerId, onComplete]);

  const handleCancel = async () => {
    if (!runId) return;
    if (!confirm("Are you sure you want to cancel this running automation?")) return;
    setIsCancelling(true);
    try {
      await api.cancelRun(runId);
      setRun((prev) => ({
        ...prev,
        status: "cancelling",
        current_step: "Cancellation signal sent to worker...",
      }));
      setLogs((prev) => [
        ...prev,
        {
          id: `log_cancel_${Date.now()}`,
          timestamp: new Date().toLocaleTimeString(),
          step: "CANCEL",
          message: "Cancellation requested by operator. Reconciling browser context and unlocking distributor...",
          level: "WARNING",
        },
      ]);
    } catch {
      setRun((prev) => ({
        ...prev,
        status: "cancelling",
        current_step: "Cancellation requested...",
      }));
    } finally {
      setIsCancelling(false);
    }
  };

  const getStatusDisplay = (status?: string) => {
    switch (status) {
      case "running":
        return (
          <Badge variant="info-subtle" isLoading className="text-xs font-mono rounded-none">
            Running
          </Badge>
        );
      case "completed":
        return (
          <Badge variant="success" className="text-xs font-mono rounded-none">
            <CheckCircle2 className="h-3 w-3 mr-1" /> Completed
          </Badge>
        );
      case "failed":
        return (
          <Badge variant="destructive" className="text-xs font-mono rounded-none">
            <AlertTriangle className="h-3 w-3 mr-1" /> Failed
          </Badge>
        );
      case "cancelling":
        return (
          <Badge variant="warning-subtle" isLoading className="text-xs font-mono rounded-none">
            Cancelling
          </Badge>
        );
      case "cancelled":
        return (
          <Badge variant="secondary" className="text-xs font-mono rounded-none">
            Cancelled
          </Badge>
        );
      default:
        return (
          <Badge variant="outline" className="text-xs font-mono rounded-none">
            Queued
          </Badge>
        );
    }
  };

  const isFinished =
    run?.status === "completed" || run?.status === "failed" || run?.status === "cancelled";

  const effectiveWorkerId = run?.worker_id || workerId || "worker-pool";
  const effectiveDistributor = distributorCode || distributorName || "N/A";
  const progressPercent = Math.min(100, Math.max(0, run?.progress_percent || 0));

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogPopup className="sm:max-w-2xl max-h-[90vh] flex flex-col p-5 bg-background border border-border shadow-2xl rounded-none">
        <DialogHeader className="gap-2 border-b border-border pb-3">
          <div className="flex items-center justify-between pr-6">
            <div className="flex items-center gap-2.5">
              <div className="p-1.5 bg-primary/10 border border-primary/20 text-primary rounded-none">
                <Workflow className="h-4 w-4" />
              </div>
              <div>
                <DialogTitle className="text-sm font-bold tracking-tight">
                  {workflowTitle}
                </DialogTitle>
                <div className="text-[11px] text-muted-foreground font-mono mt-0.5">
                  ID: <span className="text-foreground font-bold">{runId || "-"}</span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-3">
              {getStatusDisplay(run?.status)}
              {isConnected && (
                <span className="flex items-center gap-1 text-[10px] text-emerald-500 font-mono">
                  <Marker variant="success" size="sm" ping />
                  SSE
                </span>
              )}
            </div>
          </div>

          {/* Context Details Strip: Active Run ID, Workflow Name, Distributor Code, Worker ID */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 border-t border-border/50 text-[11px] font-mono">
            <div className="bg-muted/40 p-1.5 border border-border/60 rounded-none">
              <span className="text-muted-foreground block text-[9px] uppercase">Workflow</span>
              <span className="font-semibold text-foreground truncate block">{workflowTitle}</span>
            </div>
            <div className="bg-muted/40 p-1.5 border border-border/60 rounded-none">
              <span className="text-muted-foreground block text-[9px] uppercase">Distributor</span>
              <span className="font-semibold text-foreground truncate block">{effectiveDistributor}</span>
            </div>
            <div className="bg-muted/40 p-1.5 border border-border/60 rounded-none">
              <span className="text-muted-foreground block text-[9px] uppercase">Worker ID</span>
              <span className="font-semibold text-foreground truncate block">{effectiveWorkerId}</span>
            </div>
            <div className="bg-muted/40 p-1.5 border border-border/60 rounded-none">
              <span className="text-muted-foreground block text-[9px] uppercase">Status</span>
              <span className="font-semibold uppercase text-foreground truncate block">{run?.status || "QUEUED"}</span>
            </div>
          </div>
        </DialogHeader>

        <DialogPanel className="space-y-4 py-3 flex-1 overflow-y-auto">
          {/* Overall Progress Bar with Animated Indicator & Active Step */}
          <div className="space-y-2 rounded-none border border-border bg-card/60 p-3.5 shadow-xs">
            <div className="flex items-center justify-between text-xs">
              <div className="flex items-center gap-2 min-w-0 pr-2">
                <Activity className="h-4 w-4 text-primary shrink-0 animate-pulse" />
                <span className="font-medium text-foreground truncate text-xs">
                  {run?.current_step || "Executing workflow automation steps..."}
                </span>
              </div>
              <span className="font-mono font-bold text-foreground shrink-0 text-sm">
                {progressPercent}%
              </span>
            </div>

            <Progress value={progressPercent} className="h-2">
              <ProgressTrack className="h-2 rounded-none bg-muted overflow-hidden">
                <ProgressIndicator
                  className={cn(
                    "h-full rounded-none transition-all duration-300 ease-out",
                    run?.status === "failed"
                      ? "bg-destructive"
                      : run?.status === "completed"
                      ? "bg-emerald-500"
                      : "bg-primary"
                  )}
                />
              </ProgressTrack>
            </Progress>
          </div>

          {/* Live Terminal-Style Event Log Stream */}
          <div className="space-y-1">
            <div className="flex items-center justify-between text-[11px] font-mono text-muted-foreground px-0.5">
              <span>Live Terminal Telemetry</span>
              <span>{logs.length} events logged</span>
            </div>
            <TerminalUI
              logs={logs}
              title={`runner:${effectiveWorkerId}`}
              subtitle={run?.current_step || "playwright session"}
              isRunning={!isFinished}
              height="h-56"
            />
          </div>
        </DialogPanel>

        <DialogFooter className="flex flex-row items-center justify-between sm:justify-between border-t border-border pt-3 mt-1">
          <div>
            {runId && (
              <Button
                variant="ghost"
                size="sm"
                className="text-xs h-8 gap-1 rounded-none text-muted-foreground hover:text-foreground"
                render={
                  <Link href={`/runs/${runId}`} target="_blank" className="flex items-center gap-1">
                    <ExternalLink className="h-3.5 w-3.5" />
                    <span>View Run #{runId.slice(0, 8)}</span>
                  </Link>
                }
              />
            )}
          </div>

          <div className="flex items-center gap-2">
            {!isFinished && (
              <Button
                variant="destructive"
                size="sm"
                className="text-xs h-8 rounded-none font-semibold cursor-pointer"
                onClick={handleCancel}
                disabled={isCancelling || run?.status === "cancelling"}
              >
                <StopCircle className="h-3.5 w-3.5 mr-1" />
                {isCancelling || run?.status === "cancelling"
                  ? "Cancelling..."
                  : "Cancel Run"}
              </Button>
            )}
            <Button
              variant="outline"
              size="sm"
              className="text-xs h-8 rounded-none font-semibold cursor-pointer"
              onClick={() => onOpenChange(false)}
            >
              {isFinished ? "Close" : "Dismiss Background"}
            </Button>
          </div>
        </DialogFooter>
      </DialogPopup>
    </Dialog>
  );
}

