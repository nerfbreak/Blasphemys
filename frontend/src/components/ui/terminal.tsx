"use client";

import React, { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";
import { Terminal as TerminalIcon, Copy, Check } from "lucide-react";

export interface TerminalLog {
  id: string;
  timestamp: string;
  step: string;
  message: string;
  level?: "INFO" | "WARNING" | "ERROR" | "SUCCESS" | "PLAYWRIGHT";
}

interface TerminalProps {
  logs: TerminalLog[];
  title?: string;
  subtitle?: string;
  isRunning?: boolean;
  className?: string;
  height?: string;
}

export function Terminal({
  logs,
  title = "playwright-worker-runner",
  subtitle = "live telemetry stream",
  isRunning = true,
  className,
  height = "h-64",
}: TerminalProps) {
  const bottomRef = useRef<HTMLDivElement>(null);
  const [copied, setCopied] = React.useState(false);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [logs]);

  const copyLogs = () => {
    const rawText = logs
      .map((l) => `[${l.timestamp}] [${l.level || "INFO"}] [${l.step}] ${l.message}`)
      .join("\n");
    navigator.clipboard.writeText(rawText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div
      className={cn(
        "flex flex-col rounded-lg border border-border bg-[#0c0e14] text-[#d4d4d8] shadow-2xl overflow-hidden font-mono text-xs",
        className
      )}
    >
      {/* Terminal Title Bar (macOS / Unix CLI style) */}
      <div className="flex items-center justify-between border-b border-white/10 bg-[#141822] px-3.5 py-2 select-none">
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#ff5f56]/90 border border-[#e0443e]" />
            <span className="h-2.5 w-2.5 rounded-full bg-[#ffbd2e]/90 border border-[#dea123]" />
            <span className="h-2.5 w-2.5 rounded-full bg-[#27c93f]/90 border border-[#1aab29]" />
          </div>
          <div className="flex items-center gap-1.5 ml-2 text-[11px] text-muted-foreground">
            <TerminalIcon className="h-3.5 w-3.5 text-primary" />
            <span className="font-semibold text-zinc-300">{title}</span>
            <span className="text-zinc-500">•</span>
            <span className="text-zinc-500">{subtitle}</span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {isRunning && (
            <span className="flex items-center gap-1.5 text-[10px] text-emerald-400 font-medium">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-ping" />
              LIVE
            </span>
          )}
          <button
            type="button"
            onClick={copyLogs}
            className="flex items-center gap-1 text-[11px] text-zinc-400 hover:text-zinc-100 transition-colors p-1 rounded hover:bg-white/5"
            title="Copy logs"
          >
            {copied ? (
              <Check className="h-3.5 w-3.5 text-emerald-400" />
            ) : (
              <Copy className="h-3.5 w-3.5" />
            )}
          </button>
        </div>
      </div>

      {/* Terminal Log Output Area */}
      <div
        className={cn(
          "p-3.5 overflow-y-auto space-y-1.5 scrollbar-thin scrollbar-thumb-zinc-700 select-text",
          height
        )}
      >
        {logs.length === 0 ? (
          <div className="flex items-center gap-2 text-zinc-500 py-4 italic">
            <span className="text-emerald-500 font-bold">$</span> Initializing browser context...
          </div>
        ) : (
          logs.map((log, index) => {
            const isError = log.level === "ERROR";
            const isWarning = log.level === "WARNING";
            const isPlaywright = log.level === "PLAYWRIGHT" || log.step.toLowerCase().includes("playwright");

            return (
              <div
                key={log.id || index}
                className="flex items-start gap-2.5 leading-relaxed text-[11px]"
              >
                <span className="text-zinc-500 select-none shrink-0 font-mono">
                  {log.timestamp}
                </span>

                <span
                  className={cn(
                    "font-bold shrink-0 px-1 py-0.2 rounded text-[10px] select-none",
                    isError && "bg-rose-500/20 text-rose-400 border border-rose-500/30",
                    isWarning && "bg-amber-500/20 text-amber-400 border border-amber-500/30",
                    isPlaywright && "bg-purple-500/20 text-purple-400 border border-purple-500/30",
                    !isError && !isWarning && !isPlaywright && "bg-blue-500/10 text-blue-400 border border-blue-500/20"
                  )}
                >
                  [{log.step}]
                </span>

                <span
                  className={cn(
                    "flex-1 break-words",
                    isError && "text-rose-300 font-medium",
                    isWarning && "text-amber-300",
                    isPlaywright && "text-zinc-200",
                    !isError && !isWarning && !isPlaywright && "text-zinc-300"
                  )}
                >
                  {log.message}
                </span>
              </div>
            );
          })
        )}

        {isRunning && (
          <div className="flex items-center gap-2 pt-1 text-zinc-400 text-[11px]">
            <span className="text-emerald-400 font-bold">$</span>
            <span className="animate-pulse inline-block h-3.5 w-1.5 bg-emerald-400" />
          </div>
        )}

        <div ref={bottomRef} />
      </div>
    </div>
  );
}
