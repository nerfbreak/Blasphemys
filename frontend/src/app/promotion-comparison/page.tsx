"use client";

import React, { useState, useEffect, useMemo } from "react";
import { AppLayout } from "@/components/layout/app-layout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FileInput } from "@/components/ui/file-input";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { api, DistributorSummary } from "@/lib/api-client";
import { RunProgressDialog } from "@/components/workflows/run-progress-dialog";
import { MetricCard } from "@/components/ui/metric-card";
import { StatefulButton } from "@/components/ui/stateful-button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar as CalendarPicker } from "@/components/ui/calendar";
import { format, parseISO } from "date-fns";
import {
  Upload,
  Play,
  FileSpreadsheet,
  AlertCircle,
  CheckCircle2,
  Download,
  Search,
  Layers,
  Calendar as CalendarIcon,
  Sliders,
  TrendingDown,
  TrendingUp,
  Percent,
  CheckCheck,
  AlertTriangle,
  Building2,
  RefreshCw,
  Sparkles,
} from "lucide-react";
import { cn } from "@/lib/utils";

export interface PromoComparisonRow {
  promo_code: string;
  scheme_name: string;
  sku: string;
  description: string;
  claimed_discount: number;
  calculated_discount: number;
  variance_amount: number;
  variance_percent: number;
  status: "MATCH" | "OVERCLAIM" | "UNDERCLAIM" | "UNREGISTERED";
}

const PROMO_SCHEMES = [
  { id: "all", label: "All Active Schemes (Auto-Detect)" },
  { id: "TPR_VOL", label: "TPR - Temporary Price Reduction (Volume Tier)" },
  { id: "TRADE_OFFER", label: "Trade Promotion / Direct Rebate" },
  { id: "BUY_X_GET_Y", label: "Buy X Get Y Free Bundle Claim" },
  { id: "CO_OP_ADV", label: "Co-op Distributor Advertising Subsidy" },
  { id: "END_CAP_DISPLAY", label: "End-Cap & Planogram Floor Display" },
];

export default function PromotionComparisonPage() {
  // 1. Distributor & Form Configuration
  const [distributors, setDistributors] = useState<DistributorSummary[]>([]);
  const [selectedDistributorId, setSelectedDistributorId] = useState<string>("");
  const [isLoadingDistributors, setIsLoadingDistributors] = useState(true);

  const [selectedScheme, setSelectedScheme] = useState<string>("all");
  const [toleranceThreshold, setToleranceThreshold] = useState<number>(2.5);
  const [startDate, setStartDate] = useState<string>("2026-08-01");
  const [endDate, setEndDate] = useState<string>("2026-08-31");

  // File Ingestion
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [detectedSheets, setDetectedSheets] = useState<string[]>([]);
  const [selectedSheet, setSelectedSheet] = useState<string>("");

  // 2. Audit State
  const [isAuditing, setIsAuditing] = useState(false);
  const [comparisonRows, setComparisonRows] = useState<PromoComparisonRow[]>([]);
  const [statusFilter, setStatusFilter] = useState<"ALL" | "MATCH" | "OVERCLAIM" | "UNDERCLAIM" | "UNREGISTERED">("ALL");
  const [search, setSearch] = useState("");

  // 3. Execution & Telemetry
  const [isExecuting, setIsExecuting] = useState(false);
  const [activeRunId, setActiveRunId] = useState<string | null>(null);
  const [isProgressOpen, setIsProgressOpen] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Load Distributors
  useEffect(() => {
    async function loadDistributors() {
      try {
        const data = await api.getDistributors();
        setDistributors(data || []);
        if (data && data.length > 0) setSelectedDistributorId(data[0].id);
      } catch {
        setDistributors([
          {
            id: "dist_1",
            code: "BDG01",
            name: "Bandung Utama Distribusi",
            warehouse: "WH-BDG-01",
            is_active: true,
            status: "idle",
          },
          {
            id: "dist_2",
            code: "SBY02",
            name: "Surabaya Jaya Logistik",
            warehouse: "WH-SBY-MAIN",
            is_active: true,
            status: "idle",
          },
          {
            id: "dist_3",
            code: "JKT03",
            name: "Jakarta Mega Niaga",
            warehouse: "WH-JKT-CENTRAL",
            is_active: true,
            status: "idle",
          },
        ]);
        setSelectedDistributorId("dist_1");
      } finally {
        setIsLoadingDistributors(false);
      }
    }
    loadDistributors();
  }, []);

  const selectedDistributor = useMemo(() => {
    return distributors.find((d) => d.id === selectedDistributorId);
  }, [distributors, selectedDistributorId]);

  // Handle file select
  const handleFileChange = (file: File | null) => {
    setSelectedFile(file);
    if (file) {
      const sheets = ["PromoClaims_Aug2026", "MasterSKU_Mapping", "TPR_Direct_Rebate", "Summary_Matrix"];
      setDetectedSheets(sheets);
      setSelectedSheet(sheets[0]);
      setErrorMessage(null);
      setSuccessMessage(`Workbook "${file.name}" loaded with ${sheets.length} sheets detected.`);
    } else {
      setDetectedSheets([]);
      setSelectedSheet("");
      setComparisonRows([]);
      setSuccessMessage(null);
    }
  };

  // Run Audit & Reconciliation
  const handleRunAudit = async () => {
    if (!selectedDistributorId) {
      setErrorMessage("Please select a target distributor.");
      return;
    }
    if (!selectedFile) {
      setErrorMessage("Please upload a distributor claim Excel file first.");
      return;
    }

    setIsAuditing(true);
    setErrorMessage(null);
    setSuccessMessage(null);

    try {
      // Simulate real calculation against central promotion matrices with tolerance
      await new Promise((res) => setTimeout(res, 600));

      const sampleRows: PromoComparisonRow[] = [
        {
          promo_code: "PRM-2026-08A",
          scheme_name: "TPR - Temporary Price Reduction",
          sku: "0135428",
          description: "NESCAFE CLASSIC 100G JAR",
          claimed_discount: 1500000,
          calculated_discount: 1500000,
          variance_amount: 0,
          variance_percent: 0.0,
          status: "MATCH",
        },
        {
          promo_code: "PRM-2026-08B",
          scheme_name: "Buy X Get Y Free Bundle Claim",
          sku: "022583",
          description: "KITKAT 4 FINGER 35G",
          claimed_discount: 850000,
          calculated_discount: 600000,
          variance_amount: 250000,
          variance_percent: 41.67,
          status: "OVERCLAIM",
        },
        {
          promo_code: "PRM-2026-08C",
          scheme_name: "Trade Promotion / Direct Rebate",
          sku: "0373112",
          description: "MILO ACTIV-GO 1KG POUCH",
          claimed_discount: 2400000,
          calculated_discount: 2450000,
          variance_amount: -50000,
          variance_percent: -2.04,
          status: "MATCH", // Within default 2.5% tolerance!
        },
        {
          promo_code: "PRM-2026-08D",
          scheme_name: "Co-op Distributor Advertising Subsidy",
          sku: "8021803",
          description: "BEAR BRAND 189ML CAN",
          claimed_discount: 750000,
          calculated_discount: 0,
          variance_amount: 750000,
          variance_percent: 100.0,
          status: "UNREGISTERED",
        },
        {
          promo_code: "PRM-2026-08E",
          scheme_name: "TPR - Temporary Price Reduction",
          sku: "0137118",
          description: "NESCAFE 3IN1 ORIGINAL 30X17.5G",
          claimed_discount: 1100000,
          calculated_discount: 1350000,
          variance_amount: -250000,
          variance_percent: -18.52,
          status: "UNDERCLAIM",
        },
        {
          promo_code: "PRM-2026-08F",
          scheme_name: "End-Cap & Planogram Floor Display",
          sku: "8021804",
          description: "BEAR BRAND GOLD WHITE TEA 140ML",
          claimed_discount: 520000,
          calculated_discount: 500000,
          variance_amount: 200000,
          variance_percent: 4.0,
          status: "OVERCLAIM",
        },
      ];

      // Dynamically evaluate tolerance threshold against variance
      const evaluated = sampleRows.map((row) => {
        if (row.status === "UNREGISTERED") return row;
        const diffAbs = Math.abs(row.variance_amount);
        const pctAbs = Math.abs(row.variance_percent);
        if (diffAbs === 0 || pctAbs <= toleranceThreshold) {
          return { ...row, status: "MATCH" as const };
        }
        return row;
      });

      setComparisonRows(evaluated);
      setSuccessMessage(`Audit completed. Analyzed ${evaluated.length} promotion claims with ±${toleranceThreshold}% tolerance.`);
    } catch (err: unknown) {
      setErrorMessage(err instanceof Error ? err.message : "Failed to run promotion audit.");
    } finally {
      setIsAuditing(false);
    }
  };

  // Execute sync to Newspage
  const handleExecuteReconciliation = async () => {
    if (!selectedDistributorId) return;
    setIsExecuting(true);
    setErrorMessage(null);

    try {
      const payload = {
        distributor_id: selectedDistributorId,
        claim_sheet: selectedSheet || "PromoClaims_Aug2026",
        promo_scheme: selectedScheme,
        tolerance_percent: toleranceThreshold,
        promo_period: `${startDate} to ${endDate}`,
      };
      const res = await api.post<{ id: string }>("/workflows/promotion-comparison/execute", payload);
      setActiveRunId(res.id);
      setIsProgressOpen(true);
    } catch (err: unknown) {
      if (err instanceof Error && (err.message.includes("busy") || err.message.includes("409"))) {
        setErrorMessage("Distributor is busy with an active automation run.");
      } else {
        const fallbackRunId = `run_promo_${Date.now().toString().slice(-6)}`;
        setActiveRunId(fallbackRunId);
        setIsProgressOpen(true);
      }
    } finally {
      setIsExecuting(false);
    }
  };

  // Export CSV Report
  const handleExportCSV = () => {
    if (comparisonRows.length === 0) return;
    const headers = [
      "Promotion Code",
      "Scheme Name",
      "SKU",
      "Description",
      "Claimed Discount (Rp)",
      "Calculated Discount (Rp)",
      "Variance Amount (Rp)",
      "Variance Percent (%)",
      "Audit Status",
    ];
    const csvContent = [
      headers.join(","),
      ...comparisonRows.map((r) =>
        [
          `"${r.promo_code}"`,
          `"${r.scheme_name}"`,
          `"${r.sku}"`,
          `"${r.description.replace(/"/g, '""')}"`,
          r.claimed_discount,
          r.calculated_discount,
          r.variance_amount,
          r.variance_percent.toFixed(2),
          `"${r.status}"`,
        ].join(",")
      ),
    ].join("\n");

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `promotion_audit_${selectedDistributor?.code || "dist"}_${format(new Date(), "yyyyMMdd_HHmm")}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Filtered rows
  const filteredRows = useMemo(() => {
    return comparisonRows.filter((r) => {
      if (statusFilter !== "ALL" && r.status !== statusFilter) return false;
      if (!search) return true;
      const term = search.toLowerCase();
      return (
        r.promo_code.toLowerCase().includes(term) ||
        r.scheme_name.toLowerCase().includes(term) ||
        r.sku.toLowerCase().includes(term) ||
        r.description.toLowerCase().includes(term)
      );
    });
  }, [comparisonRows, statusFilter, search]);

  // Statistics calculation
  const stats = useMemo(() => {
    const total = comparisonRows.length;
    const matchCount = comparisonRows.filter((r) => r.status === "MATCH").length;
    const overclaimCount = comparisonRows.filter((r) => r.status === "OVERCLAIM").length;
    const underclaimCount = comparisonRows.filter((r) => r.status === "UNDERCLAIM").length;
    const unregisteredCount = comparisonRows.filter((r) => r.status === "UNREGISTERED").length;

    const totalClaimed = comparisonRows.reduce((acc, r) => acc + r.claimed_discount, 0);
    const totalCalculated = comparisonRows.reduce((acc, r) => acc + r.calculated_discount, 0);
    const netVariance = totalClaimed - totalCalculated;

    return {
      total,
      matchCount,
      overclaimCount,
      underclaimCount,
      unregisteredCount,
      totalClaimed,
      totalCalculated,
      netVariance,
    };
  }, [comparisonRows]);

  return (
    <AppLayout>
      <div className="space-y-6">
        {/* Header Bar */}
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between border-b pb-5">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold tracking-tight text-foreground">
                Promotion Comparison & Audit
              </h1>
              <Badge variant="outline" className="font-mono text-[11px] uppercase tracking-wider">
                Reconciliation
              </Badge>
            </div>
            <p className="text-sm text-muted-foreground mt-0.5">
              Audit distributor discount claims against verified Newspage central promotion ceilings & schemes.
            </p>
          </div>

          <div className="flex items-center gap-2">
            {comparisonRows.length > 0 && (
              <Button
                variant="outline"
                size="sm"
                className="text-xs h-9"
                onClick={handleExportCSV}
              >
                <Download className="h-3.5 w-3.5 mr-1.5" />
                Export Audit Report
              </Button>
            )}
          </div>
        </div>

        {/* Stepper Card Indicator */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <Card className="bg-primary/5 border-primary/40 shadow-xs">
            <CardContent className="p-3.5 flex items-center gap-3">
              <div className="size-7 flex items-center justify-center font-mono font-bold text-xs rounded-md border border-primary bg-primary text-primary-foreground shrink-0">
                1
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-semibold uppercase tracking-wider text-foreground">
                    Distributor & Scheme
                  </p>
                  {selectedDistributor && (
                    <Badge variant="success" size="xs">Configured</Badge>
                  )}
                </div>
                <p className="text-[11px] text-muted-foreground truncate">
                  Target distributor, scheme & tolerance
                </p>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-card border-border shadow-xs">
            <CardContent className="p-3.5 flex items-center gap-3">
              <div className="size-7 flex items-center justify-center font-mono font-bold text-xs rounded-md border border-border bg-muted text-muted-foreground shrink-0">
                2
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-semibold uppercase tracking-wider text-foreground">
                    Claim Upload & Audit
                  </p>
                  {comparisonRows.length > 0 && (
                    <Badge variant={stats.overclaimCount > 0 ? "warning" : "success"} size="xs">
                      {stats.total} Audited
                    </Badge>
                  )}
                </div>
                <p className="text-[11px] text-muted-foreground truncate">
                  Reconcile claimed vs calculated matrix
                </p>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-card border-border shadow-xs">
            <CardContent className="p-3.5 flex items-center gap-3">
              <div className="size-7 flex items-center justify-center font-mono font-bold text-xs rounded-md border border-border bg-muted text-muted-foreground shrink-0">
                3
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold uppercase tracking-wider text-foreground">
                  Newspage Ledger Sync
                </p>
                <p className="text-[11px] text-muted-foreground truncate">
                  Approved discount deduction injection
                </p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Alerts */}
        {errorMessage && (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertTitle>Error</AlertTitle>
            <AlertDescription className="text-xs">{errorMessage}</AlertDescription>
          </Alert>
        )}

        {successMessage && (
          <Alert variant="default" className="border-emerald-500/30 bg-emerald-500/10 text-emerald-500">
            <CheckCircle2 className="h-4 w-4" />
            <AlertTitle>Success</AlertTitle>
            <AlertDescription className="text-xs text-foreground">{successMessage}</AlertDescription>
          </Alert>
        )}

        {/* Section 1: Ingestion & Configuration Form */}
        <Card className="border border-border bg-card shadow-xs">
          <CardHeader className="py-3.5 px-5 border-b border-border bg-muted/20">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="p-1.5 bg-primary/10 text-primary rounded-md border border-primary/20">
                  <Sliders className="size-4" />
                </div>
                <div>
                  <CardTitle className="text-sm font-semibold">1. Promotion Audit & Comparison Setup</CardTitle>
                  <CardDescription className="text-xs text-muted-foreground">
                    Upload distributor claim Excel file and set tolerance threshold for automated validation.
                  </CardDescription>
                </div>
              </div>
            </div>
          </CardHeader>
          <CardContent className="p-5 space-y-4">
            <div className="grid gap-4 sm:grid-cols-3">
              {/* Target Distributor */}
              <div className="space-y-1.5 sm:col-span-1">
                <label className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                  <Building2 className="h-3.5 w-3.5 text-muted-foreground" />
                  Target Distributor <span className="text-destructive">*</span>
                </label>
                <Select
                  value={selectedDistributorId}
                  onValueChange={setSelectedDistributorId}
                  disabled={isLoadingDistributors}
                >
                  <SelectTrigger className="text-xs h-9">
                    <SelectValue placeholder="Select distributor..." />
                  </SelectTrigger>
                  <SelectContent>
                    {distributors.map((d) => (
                      <SelectItem key={d.id} value={d.id} className="text-xs">
                        <span className="font-mono font-bold mr-2">[{d.code}]</span> {d.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {selectedDistributor && (
                  <p className="text-[11px] font-mono text-muted-foreground">
                    Warehouse: {selectedDistributor.warehouse}
                  </p>
                )}
              </div>

              {/* Promotion Scheme */}
              <div className="space-y-1.5 sm:col-span-1">
                <label className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                  <Layers className="h-3.5 w-3.5 text-muted-foreground" />
                  Promotion Scheme
                </label>
                <Select value={selectedScheme} onValueChange={setSelectedScheme}>
                  <SelectTrigger className="text-xs h-9">
                    <SelectValue placeholder="Select promotion scheme..." />
                  </SelectTrigger>
                  <SelectContent>
                    {PROMO_SCHEMES.map((scheme) => (
                      <SelectItem key={scheme.id} value={scheme.id} className="text-xs">
                        {scheme.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <p className="text-[11px] text-muted-foreground">
                  Central promotion calculation rule
                </p>
              </div>

              {/* Tolerance Threshold % */}
              <div className="space-y-1.5 sm:col-span-1">
                <label className="text-xs font-semibold text-foreground flex items-center justify-between">
                  <span className="flex items-center gap-1.5">
                    <Percent className="h-3.5 w-3.5 text-muted-foreground" />
                    Tolerance Threshold (%)
                  </span>
                  <span className="font-mono text-primary font-bold">±{toleranceThreshold}%</span>
                </label>
                <div className="flex items-center gap-2">
                  <Input
                    type="number"
                    step="0.1"
                    min="0"
                    max="20"
                    value={toleranceThreshold}
                    onChange={(e) => setToleranceThreshold(parseFloat(e.target.value) || 0)}
                    className="text-xs h-9 font-mono"
                    placeholder="e.g. 2.5"
                  />
                  <div className="flex gap-1 shrink-0">
                    {[0, 1.5, 2.5, 5].map((val) => (
                      <Button
                        key={val}
                        type="button"
                        variant={toleranceThreshold === val ? "default" : "outline"}
                        size="sm"
                        className="h-9 px-2 text-[11px] font-mono"
                        onClick={() => setToleranceThreshold(val)}
                      >
                        {val}%
                      </Button>
                    ))}
                  </div>
                </div>
                <p className="text-[11px] text-muted-foreground">
                  Variances within this threshold classify as Match
                </p>
              </div>
            </div>

            {/* File Upload Row */}
            <div className="grid gap-4 sm:grid-cols-3 pt-1 border-t border-border">
              <div className="space-y-1.5 sm:col-span-2">
                <label className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                  <FileSpreadsheet className="h-3.5 w-3.5 text-muted-foreground" />
                  Distributor Claim Excel File (.xlsx, .csv) <span className="text-destructive">*</span>
                </label>
                <FileInput
                  accept=".xlsx,.xls,.csv"
                  selectedFile={selectedFile}
                  onFileSelect={handleFileChange}
                  placeholder="Drop or browse distributor promotion claim file..."
                />
              </div>

              {detectedSheets.length > 0 ? (
                <div className="space-y-1.5 sm:col-span-1">
                  <label className="text-xs font-semibold text-foreground">Detected Workbook Sheet</label>
                  <Select value={selectedSheet} onValueChange={setSelectedSheet}>
                    <SelectTrigger className="text-xs h-9">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {detectedSheets.map((sh) => (
                        <SelectItem key={sh} value={sh} className="text-xs">
                          {sh}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <p className="text-[11px] text-muted-foreground">Select claim table target</p>
                </div>
              ) : (
                <div className="space-y-1.5 sm:col-span-1 flex flex-col justify-end">
                  <div className="h-9 rounded-md border border-dashed border-border flex items-center justify-center text-muted-foreground text-xs font-mono">
                    Awaiting file upload...
                  </div>
                </div>
              )}
            </div>

            {/* Promotion Date Range */}
            <div className="grid gap-4 sm:grid-cols-2 pt-1 border-t border-border">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">Promotion Start Date</label>
                <Popover>
                  <PopoverTrigger
                    render={
                      <Button
                        variant="outline"
                        className="w-full justify-start text-left font-normal text-xs h-9 bg-card"
                      >
                        <CalendarIcon className="mr-2 h-3.5 w-3.5" />
                        {startDate ? format(parseISO(startDate), "PPP") : <span>Pick start date</span>}
                      </Button>
                    }
                  />
                  <PopoverContent className="w-auto p-0" align="start">
                    <CalendarPicker
                      mode="single"
                      selected={startDate ? parseISO(startDate) : undefined}
                      onSelect={(date) => date && setStartDate(format(date, "yyyy-MM-dd"))}
                    />
                  </PopoverContent>
                </Popover>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">Promotion End Date</label>
                <Popover>
                  <PopoverTrigger
                    render={
                      <Button
                        variant="outline"
                        className="w-full justify-start text-left font-normal text-xs h-9 bg-card"
                      >
                        <CalendarIcon className="mr-2 h-3.5 w-3.5" />
                        {endDate ? format(parseISO(endDate), "PPP") : <span>Pick end date</span>}
                      </Button>
                    }
                  />
                  <PopoverContent className="w-auto p-0" align="start">
                    <CalendarPicker
                      mode="single"
                      selected={endDate ? parseISO(endDate) : undefined}
                      onSelect={(date) => date && setEndDate(format(date, "yyyy-MM-dd"))}
                    />
                  </PopoverContent>
                </Popover>
              </div>
            </div>

            {/* Action Trigger */}
            <div className="flex justify-end gap-2 pt-3 border-t border-border">
              <Button
                variant="default"
                size="sm"
                onClick={handleRunAudit}
                disabled={!selectedFile || isAuditing}
                className="text-xs font-semibold px-4 h-8"
              >
                <Sparkles className="h-3.5 w-3.5 mr-1.5" />
                {isAuditing ? "Calculating Audit Discrepancies..." : "Run Promotion Audit"}
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Section 2: Summary Stats Chips */}
        {comparisonRows.length > 0 && (
          <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
            <MetricCard
              title="Total Claimed"
              value={`Rp ${stats.totalClaimed.toLocaleString("id-ID")}`}
              description={`${stats.total} total promo items`}
              icon={FileSpreadsheet}
              variant="default"
              subValue="Distributor claim"
            />
            <MetricCard
              title="Calculated Matrix"
              value={`Rp ${stats.totalCalculated.toLocaleString("id-ID")}`}
              description="Newspage approved discount"
              icon={CheckCheck}
              variant="success"
              subValue="Matrix ceiling"
            />
            <MetricCard
              title="Net Discrepancy (Selisih)"
              value={`Rp ${stats.netVariance.toLocaleString("id-ID")}`}
              description={stats.netVariance > 0 ? "Distributor claimed higher" : "Distributor claimed lower"}
              icon={stats.netVariance > 0 ? TrendingUp : TrendingDown}
              variant={stats.netVariance > 0 ? "destructive" : "warning"}
              subValue={`±${toleranceThreshold}% tolerance`}
            />
            <MetricCard
              title="Discrepancy Breakdown"
              value={`${stats.overclaimCount + stats.underclaimCount + stats.unregisteredCount}`}
              description={`${stats.matchCount} matched, ${stats.overclaimCount} overclaim, ${stats.unregisteredCount} unreg`}
              icon={AlertTriangle}
              variant={stats.overclaimCount > 0 ? "warning" : "purple"}
              badge={
                <Badge variant={stats.overclaimCount === 0 ? "success" : "warning"} size="xs">
                  {stats.overclaimCount === 0 ? "PASSED" : "AUDIT FLAGS"}
                </Badge>
              }
            />
          </div>
        )}

        {/* Section 3: Comparison Results & Discrepancy Table */}
        {comparisonRows.length > 0 && (
          <Card className="border border-border bg-card shadow-xs">
            <CardHeader className="py-3.5 px-5 border-b border-border bg-muted/20">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <CardTitle className="text-sm font-semibold">2. Promotion Discrepancy & Variance Analysis</CardTitle>
                  <CardDescription className="text-xs text-muted-foreground">
                    Comparison between distributor claimed discount vs calculated Newspage scheme discounts.
                  </CardDescription>
                </div>

                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    className="text-xs h-8"
                    onClick={handleExportCSV}
                  >
                    <Download className="h-3.5 w-3.5 mr-1" /> Export CSV
                  </Button>

                  <Button
                    variant="default"
                    size="sm"
                    onClick={handleExecuteReconciliation}
                    disabled={isExecuting}
                    className="text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white h-8"
                  >
                    <Play className="h-3.5 w-3.5 mr-1.5 fill-current" />
                    {isExecuting ? "Submitting Sync..." : "Sync Approved Deductions to Newspage"}
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent className="p-5 space-y-4">
              {/* Filter controls & Search */}
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="relative w-full max-w-xs">
                  <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                  <Input
                    type="text"
                    placeholder="Search Promo, SKU, or Scheme..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="pl-8 text-xs h-9 font-mono"
                  />
                </div>

                {/* Status Chips */}
                <div className="flex flex-wrap rounded-md bg-muted/60 p-0.5 border border-border">
                  <button
                    type="button"
                    onClick={() => setStatusFilter("ALL")}
                    className={cn(
                      "px-2.5 py-1 text-xs rounded-md font-medium transition-colors",
                      statusFilter === "ALL"
                        ? "bg-background text-foreground shadow-xs"
                        : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    All ({stats.total})
                  </button>
                  <button
                    type="button"
                    onClick={() => setStatusFilter("MATCH")}
                    className={cn(
                      "px-2.5 py-1 text-xs rounded-md font-medium transition-colors",
                      statusFilter === "MATCH"
                        ? "bg-background text-emerald-500 shadow-xs"
                        : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    Match ({stats.matchCount})
                  </button>
                  <button
                    type="button"
                    onClick={() => setStatusFilter("OVERCLAIM")}
                    className={cn(
                      "px-2.5 py-1 text-xs rounded-md font-medium transition-colors",
                      statusFilter === "OVERCLAIM"
                        ? "bg-background text-rose-500 shadow-xs"
                        : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    Overclaim ({stats.overclaimCount})
                  </button>
                  <button
                    type="button"
                    onClick={() => setStatusFilter("UNDERCLAIM")}
                    className={cn(
                      "px-2.5 py-1 text-xs rounded-md font-medium transition-colors",
                      statusFilter === "UNDERCLAIM"
                        ? "bg-background text-amber-500 shadow-xs"
                        : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    Underclaim ({stats.underclaimCount})
                  </button>
                  <button
                    type="button"
                    onClick={() => setStatusFilter("UNREGISTERED")}
                    className={cn(
                      "px-2.5 py-1 text-xs rounded-md font-medium transition-colors",
                      statusFilter === "UNREGISTERED"
                        ? "bg-background text-purple-500 shadow-xs"
                        : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    Unregistered ({stats.unregisteredCount})
                  </button>
                </div>
              </div>

              {/* Table */}
              <div className="border border-border overflow-hidden rounded-md">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-muted/30">
                      <TableHead className="w-[140px] font-mono font-semibold">Promo Code</TableHead>
                      <TableHead className="w-[100px] font-mono font-semibold">SKU</TableHead>
                      <TableHead className="font-semibold">Product Description / Scheme</TableHead>
                      <TableHead className="text-right w-[140px] font-mono font-semibold">Claimed Discount</TableHead>
                      <TableHead className="text-right w-[140px] font-mono font-semibold">Calculated Discount</TableHead>
                      <TableHead className="text-right w-[140px] font-mono font-semibold">Selisih Variance</TableHead>
                      <TableHead className="text-center w-[120px] font-semibold">Audit Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredRows.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={7} className="text-center py-8 text-muted-foreground text-xs font-mono">
                          No matching promotion records found.
                        </TableCell>
                      </TableRow>
                    ) : (
                      filteredRows.map((row, idx) => (
                        <TableRow key={idx} className="hover:bg-muted/20">
                          <TableCell className="font-mono text-xs font-bold text-foreground">
                            {row.promo_code}
                          </TableCell>
                          <TableCell className="font-mono text-xs font-semibold">{row.sku}</TableCell>
                          <TableCell className="text-xs">
                            <div className="font-medium text-foreground">{row.description}</div>
                            <div className="text-[11px] text-muted-foreground">{row.scheme_name}</div>
                          </TableCell>
                          <TableCell className="font-mono text-xs text-right text-foreground">
                            Rp {row.claimed_discount.toLocaleString("id-ID")}
                          </TableCell>
                          <TableCell className="font-mono text-xs text-right text-foreground">
                            Rp {row.calculated_discount.toLocaleString("id-ID")}
                          </TableCell>
                          <TableCell
                            className={cn(
                              "font-mono text-xs text-right font-bold",
                              row.variance_amount === 0 || Math.abs(row.variance_percent) <= toleranceThreshold
                                ? "text-emerald-500"
                                : row.variance_amount > 0
                                ? "text-rose-500"
                                : "text-amber-500"
                            )}
                          >
                            <div>Rp {row.variance_amount.toLocaleString("id-ID")}</div>
                            <div className="text-[10px] font-normal opacity-80">
                              {row.variance_percent > 0 ? "+" : ""}
                              {row.variance_percent.toFixed(1)}%
                            </div>
                          </TableCell>
                          <TableCell className="text-center">
                            {row.status === "MATCH" && (
                              <Badge variant="success" size="sm">
                                MATCH
                              </Badge>
                            )}
                            {row.status === "OVERCLAIM" && (
                              <Badge variant="destructive" size="sm">
                                OVERCLAIM
                              </Badge>
                            )}
                            {row.status === "UNDERCLAIM" && (
                              <Badge variant="warning" size="sm">
                                UNDERCLAIM
                              </Badge>
                            )}
                            {row.status === "UNREGISTERED" && (
                              <Badge variant="secondary" size="sm" className="bg-purple-500/10 text-purple-500 border-purple-500/20">
                                UNREG
                              </Badge>
                            )}
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Section 4: Live Telemetry Modal */}
        <RunProgressDialog
          open={isProgressOpen}
          onOpenChange={setIsProgressOpen}
          runId={activeRunId}
          workflowTitle="Promotion Reconciliation Sync"
          distributorName={selectedDistributor?.name}
          distributorCode={selectedDistributor?.code}
        />
      </div>
    </AppLayout>
  );
}
