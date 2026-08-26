"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
import { AppLayout } from "@/components/layout/app-layout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { MetricCard } from "@/components/ui/metric-card";
import { DataTableToolbar } from "@/components/ui/data-table-toolbar";
import { DataTableFacetedFilter, type DataTableFacetedFilterOption } from "@/components/ui/data-table-faceted-filter";
import { CopyButton } from "@/components/ui/copy-button";
import { useAuth } from "@/lib/auth-context";
import { api } from "@/lib/api-client";
import { formatDate, cn } from "@/lib/utils";
import {
  ShieldAlert,
  RefreshCw,
  Eye,
  User,
  Activity,
  Layers,
  Clock,
  Shield,
  FileCode2,
} from "lucide-react";

export interface AuditLogEntry {
  id: string;
  actor_email: string;
  actor_role: string;
  action: string;
  resource_type: string;
  resource_id?: string | null;
  details?: Record<string, unknown> | null;
  ip_address?: string | null;
  created_at: string;
}

const INITIAL_AUDIT_LOGS: AuditLogEntry[] = [
  {
    id: "aud_01",
    actor_email: "superuser@np-next.internal",
    actor_role: "SUPERUSER",
    action: "UPDATE_DISTRIBUTOR_CONFIG",
    resource_type: "distributor",
    resource_id: "dist_1",
    details: {
      field: "parser_override",
      old_value: null,
      new_value: { sku_column_index: 20, qty_column_name: "StokAkhir" },
    },
    ip_address: "10.0.4.12",
    created_at: new Date(Date.now() - 1000 * 60 * 12).toISOString(),
  },
  {
    id: "aud_02",
    actor_email: "operator1@np-next.internal",
    actor_role: "OPERATOR",
    action: "EXECUTE_WORKFLOW_RUN",
    resource_type: "automation_run",
    resource_id: "run_88921",
    details: {
      workflow_type: "inventory_adjustment",
      distributor_code: "BDG01",
      mismatch_count: 85,
    },
    ip_address: "10.0.4.55",
    created_at: new Date(Date.now() - 1000 * 60 * 45).toISOString(),
  },
  {
    id: "aud_03",
    actor_email: "superuser@np-next.internal",
    actor_role: "SUPERUSER",
    action: "CREATE_SKU_LEADING_ZERO_RULE",
    resource_type: "sku_rule",
    resource_id: "rule_1",
    details: {
      prefix: "135428",
      target_length: 7,
    },
    ip_address: "10.0.4.12",
    created_at: new Date(Date.now() - 1000 * 60 * 120).toISOString(),
  },
  {
    id: "aud_04",
    actor_email: "superuser@np-next.internal",
    actor_role: "SUPERUSER",
    action: "USER_LOGIN_SUCCESS",
    resource_type: "auth",
    resource_id: "usr_1",
    details: { auth_method: "password" },
    ip_address: "10.0.4.12",
    created_at: new Date(Date.now() - 1000 * 60 * 300).toISOString(),
  },
];

const RESOURCE_FILTER_OPTIONS: DataTableFacetedFilterOption[] = [
  { label: "Distributor", value: "distributor" },
  { label: "Automation Run", value: "automation_run" },
  { label: "SKU Rule", value: "sku_rule" },
  { label: "Auth & Session", value: "auth" },
  { label: "User Account", value: "user" },
  { label: "System Settings", value: "settings" },
];

const ACTION_FILTER_OPTIONS: DataTableFacetedFilterOption[] = [
  { label: "EXECUTE_WORKFLOW_RUN", value: "EXECUTE_WORKFLOW_RUN" },
  { label: "UPDATE_DISTRIBUTOR_CONFIG", value: "UPDATE_DISTRIBUTOR_CONFIG" },
  { label: "CREATE_SKU_LEADING_ZERO_RULE", value: "CREATE_SKU_LEADING_ZERO_RULE" },
  { label: "USER_LOGIN_SUCCESS", value: "USER_LOGIN_SUCCESS" },
];

export default function AuditLogsPage() {
  const { user } = useAuth();
  const isSuperuser = user?.role === "SUPERUSER";

  const [logs, setLogs] = useState<AuditLogEntry[]>(INITIAL_AUDIT_LOGS);
  const [searchTerm, setSearchTerm] = useState("");
  const [resourceFilters, setResourceFilters] = useState<Set<string>>(new Set());
  const [actionFilters, setActionFilters] = useState<Set<string>>(new Set());
  const [isLoading, setIsLoading] = useState(false);

  // Selected Log detail modal
  const [selectedLog, setSelectedLog] = useState<AuditLogEntry | null>(null);

  const loadAuditLogs = useCallback(async () => {
    setIsLoading(true);
    try {
      const data = await api.get<AuditLogEntry[]>("/audit-logs");
      if (data && Array.isArray(data) && data.length > 0) {
        setLogs(data);
      }
    } catch {
      // Fallback
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAuditLogs();
  }, [loadAuditLogs]);

  const filteredLogs = useMemo(() => {
    return logs.filter((l) => {
      const term = searchTerm.toLowerCase();
      const matchesSearch =
        l.actor_email.toLowerCase().includes(term) ||
        l.action.toLowerCase().includes(term) ||
        (l.resource_id && l.resource_id.toLowerCase().includes(term));

      const matchesResource = resourceFilters.size === 0 || resourceFilters.has(l.resource_type);
      const matchesAction = actionFilters.size === 0 || actionFilters.has(l.action);

      return matchesSearch && matchesResource && matchesAction;
    });
  }, [logs, searchTerm, resourceFilters, actionFilters]);

  // Derived metrics
  const totalEvents = logs.length;
  const securityEventsCount = useMemo(
    () => logs.filter((l) => l.resource_type === "auth" || l.action.includes("SECURITY") || l.action.includes("LOGIN")).length,
    [logs]
  );
  const workflowEventsCount = useMemo(
    () => logs.filter((l) => l.resource_type === "automation_run" || l.action.includes("WORKFLOW")).length,
    [logs]
  );

  const getActionBadge = (action: string) => {
    if (action.startsWith("CREATE")) {
      return <Badge variant="success" className="font-mono text-[9px]">{action}</Badge>;
    }
    if (action.startsWith("DELETE") || action.includes("CANCEL")) {
      return <Badge variant="destructive" className="font-mono text-[9px]">{action}</Badge>;
    }
    if (action.startsWith("UPDATE")) {
      return <Badge variant="warning" className="font-mono text-[9px]">{action}</Badge>;
    }
    return <Badge variant="secondary" className="font-mono text-[9px]">{action}</Badge>;
  };

  const isFiltered = Boolean(searchTerm || resourceFilters.size > 0 || actionFilters.size > 0);
  const handleResetFilters = () => {
    setSearchTerm("");
    setResourceFilters(new Set());
    setActionFilters(new Set());
  };

  return (
    <AppLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between border-b pb-5">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2">
                <ShieldAlert className="h-6 w-6 text-primary" />
                Security & Audit Trail Logs
              </h1>
            </div>
            <p className="text-sm text-muted-foreground mt-0.5">
              Immutable ledger of administrative changes, security modifications, and workflow trigger actions.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={loadAuditLogs} disabled={isLoading} className="h-8 text-xs font-medium gap-1.5 shadow-sm">
              <RefreshCw className={cn("h-3.5 w-3.5", isLoading && "animate-spin")} />
              Refresh Logs
            </Button>
          </div>
        </div>

        {/* Metrics Overview */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <MetricCard
            title="Total Logged Events"
            value={totalEvents}
            description="Immutable audit ledger records"
            icon={Layers}
          />
          <MetricCard
            title="Security & Access Logs"
            value={securityEventsCount}
            description="Auth, sessions & security operations"
            variant="warning"
            icon={Shield}
          />
          <MetricCard
            title="Workflow Triggers"
            value={workflowEventsCount}
            description="Pipeline execution & cancel audits"
            variant="success"
            icon={Activity}
          />
        </div>

        {/* DataTableToolbar & Filters */}
        <Card className="p-3 bg-card shadow-xs">
          <DataTableToolbar
            searchValue={searchTerm}
            onSearchChange={setSearchTerm}
            searchPlaceholder="Search actor email, action, resource ID..."
            isFiltered={isFiltered}
            onReset={handleResetFilters}
            showViewOptions={false}
          >
            <DataTableFacetedFilter
              title="Resource Type"
              options={RESOURCE_FILTER_OPTIONS}
              selectedValues={resourceFilters}
              onSelect={setResourceFilters}
            />
            <DataTableFacetedFilter
              title="Action"
              options={ACTION_FILTER_OPTIONS}
              selectedValues={actionFilters}
              onSelect={setActionFilters}
            />
          </DataTableToolbar>
        </Card>

        {/* Audit Log Table */}
        <Card className="border-border shadow-xs">
          <CardHeader className="py-3 px-4 border-b border-border bg-muted/10">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm font-semibold">Audit Records</CardTitle>
              <Badge variant="outline" className="font-mono text-xs">{filteredLogs.length} Events</Badge>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-[170px]">Timestamp</TableHead>
                  <TableHead>Actor / Role</TableHead>
                  <TableHead>Action</TableHead>
                  <TableHead>Resource</TableHead>
                  <TableHead>IP Address</TableHead>
                  <TableHead className="text-right w-[90px]">Details</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredLogs.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="h-28 text-center text-xs text-muted-foreground">
                      No audit log records found matching your filter.
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredLogs.map((log) => (
                    <TableRow key={log.id}>
                      <TableCell className="font-mono text-xs text-muted-foreground">
                        {formatDate(log.created_at)}
                      </TableCell>
                      <TableCell>
                        <div className="font-mono text-xs font-semibold text-foreground flex items-center gap-1.5">
                          <User className="h-3 w-3 text-primary" />
                          {log.actor_email}
                        </div>
                        <span className="text-[10px] text-muted-foreground font-mono">{log.actor_role}</span>
                      </TableCell>
                      <TableCell>{getActionBadge(log.action)}</TableCell>
                      <TableCell>
                        <div className="font-mono text-xs capitalize">{log.resource_type}</div>
                        {log.resource_id && (
                          <div className="text-[10px] text-muted-foreground font-mono truncate max-w-[120px]">
                            {log.resource_id}
                          </div>
                        )}
                      </TableCell>
                      <TableCell className="font-mono text-xs text-muted-foreground">
                        {log.ip_address || "127.0.0.1"}
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setSelectedLog(log)}
                          className="h-7 px-2 text-xs"
                        >
                          <Eye className="h-3 w-3 mr-1" />
                          Inspect
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        {/* Inspect Log Modal */}
        <Dialog open={!!selectedLog} onOpenChange={(open) => !open && setSelectedLog(null)}>
          <DialogContent className="sm:max-w-lg">
            <DialogHeader>
              <DialogTitle className="text-base font-semibold flex items-center gap-2">
                <FileCode2 className="h-4 w-4 text-primary" />
                Audit Event Payload
              </DialogTitle>
              <DialogDescription className="text-xs font-mono">
                Log ID: {selectedLog?.id} • Action: {selectedLog?.action}
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-3 py-2 text-xs">
              <div className="grid grid-cols-2 gap-2 text-muted-foreground">
                <div>
                  <span>Actor:</span>
                  <p className="font-mono font-semibold text-foreground">{selectedLog?.actor_email}</p>
                </div>
                <div>
                  <span>IP Address:</span>
                  <p className="font-mono font-semibold text-foreground">{selectedLog?.ip_address || "-"}</p>
                </div>
              </div>
              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-foreground text-[11px]">Event Details JSON</span>
                  {selectedLog?.details && (
                    <CopyButton
                      text={JSON.stringify(selectedLog.details, null, 2)}
                      iconOnly
                      className="h-6 w-6"
                    />
                  )}
                </div>
                <div className="rounded-none bg-muted/40 p-3 font-mono text-xs border border-border">
                  <pre className="overflow-x-auto text-[11px]">
                    {JSON.stringify(selectedLog?.details || {}, null, 2)}
                  </pre>
                </div>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </AppLayout>
  );
}
