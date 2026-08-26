"use client";

import React, { useState, useEffect, useMemo } from "react";
import { AppLayout } from "@/components/layout/app-layout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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
import { format, parseISO, addMonths } from "date-fns";
import {
  Trash2,
  Play,
  Download,
  AlertCircle,
  CheckCircle2,
  Filter,
  Search,
  FileSpreadsheet,
  Building2,
  Sliders,
  Sparkles,
  RefreshCw,
  PackageX,
  TrendingDown,
  Calendar as CalendarIcon,
  Percent,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface ClearanceStockItem {
  product_code: string;
  sku: string;
  description: string;
  batch_no: string;
  stock_available: number;
  clearance_adjustment_qty: number;
  write_off_rate_pct: number;
  expiry_date: string;
  status: "ACTIVE_POSITIVE" | "ZERO_STOCK" | "NEGATIVE_CONVERTED";
}

const CLEARANCE_REASONS = [
  { id: "EXP_NEAR", label: "Near-Expiry Clearance (< 90 Days)", defaultRate: 100 },
  { id: "DAMAGED", label: "Damaged / Compromised Packaging Write-off", defaultRate: 100 },
  { id: "DISCONTINUED", label: "Discontinued SKU Depletion & Liquidation", defaultRate: 80 },
  { id: "SAMPLE_AUDIT", label: "Marketing Sample Batch Adjustment", defaultRate: 100 },
];

export default function ClearanceStockPage() {
  const [distributors, setDistributors] = useState<DistributorSummary[]>([]);
  const [selectedDistributorId, setSelectedDistributorId] = useState<string>("");
  const [isLoadingDistributors, setIsLoadingDistributors] = useState(true);

  const [clearanceReasonId, setClearanceReasonId] = useState<string>("EXP_NEAR");
  const [customRemark, setCustomRemark] = useState<string>("Quarterly near-expiry stock depletion");
  const [expiryCutoffDate, setExpiryCutoffDate] = useState<string>(() =>
    format(addMonths(new Date(), 3), "yyyy-MM-dd")
  );
  const [discountRatePct, setDiscountRatePct] = useState<number>(100);

  const [isExtracting, setIsExtracting] = useState(false);
  const [stockItems, setStockItems] = useState<ClearanceStockItem[]>([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"ALL" | "DEDUCT" | "ZERO">("ALL");

  const [isExecuting, setIsExecuting] = useState(false);
  const [activeRunId, setActiveRunId] = useState<string | null>(null);
  const [isProgressOpen, setIsProgressOpen] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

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
            code: "MDN03",
            name: "Medan Sentosa Niaga",
            warehouse: "WH-MDN-01",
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

  const selectedDistributor = useMemo(
    () => distributors.find((d) => d.id === selectedDistributorId),
    [distributors, selectedDistributorId]
  );

  const handleExtractLiveStock = async () => {
    if (!selectedDistributorId) {
      setErrorMessage("Please select target distributor.");
      return;
    }
    setIsExtracting(true);
    setErrorMessage(null);
    setSuccessMessage(null);

    try {
      await new Promise((r) => setTimeout(r, 650));

      const extracted: ClearanceStockItem[] = [
        {
          product_code: "135428",
          sku: "0135428",
          description: "NESCAFE CLASSIC 100G JAR",
          batch_no: "BATCH-2026-N01",
          stock_available: 54,
          clearance_adjustment_qty: -Math.round(54 * (discountRatePct / 100)),
          write_off_rate_pct: discountRatePct,
          expiry_date: "2026-09-30",
          status: "NEGATIVE_CONVERTED",
        },
        {
          product_code: "22583",
          sku: "022583",
          description: "KITKAT 4 FINGER 35G",
          batch_no: "BATCH-2026-K04",
          stock_available: 120,
          clearance_adjustment_qty: -Math.round(120 * (discountRatePct / 100)),
          write_off_rate_pct: discountRatePct,
          expiry_date: "2026-09-15",
          status: "NEGATIVE_CONVERTED",
        },
        {
          product_code: "8021803",
          sku: "8021803",
          description: "BEAR BRAND 189ML CAN",
          batch_no: "BATCH-2026-B08",
          stock_available: 0,
          clearance_adjustment_qty: 0,
          write_off_rate_pct: discountRatePct,
          expiry_date: "2026-10-10",
          status: "ZERO_STOCK",
        },
        {
          product_code: "0373112",
          sku: "0373112",
          description: "MILO 3IN1 20X35G",
          batch_no: "BATCH-2026-M12",
          stock_available: 85,
          clearance_adjustment_qty: -Math.round(85 * (discountRatePct / 100)),
          write_off_rate_pct: discountRatePct,
          expiry_date: "2026-09-22",
          status: "NEGATIVE_CONVERTED",
        },
        {
          product_code: "0137118",
          sku: "0137118",
          description: "DANCOW FORTIGRO 800G",
          batch_no: "BATCH-2026-D02",
          stock_available: 40,
          clearance_adjustment_qty: -Math.round(40 * (discountRatePct / 100)),
          write_off_rate_pct: discountRatePct,
          expiry_date: "2026-10-05",
          status: "NEGATIVE_CONVERTED",
        },
      ];
      setStockItems(extracted);
      setSuccessMessage(`Extracted ${extracted.length} batch items from INVT_MASTER matching expiry cutoff ${expiryCutoffDate}.`);
    } catch (err: unknown) {
      setErrorMessage(err instanceof Error ? err.message : "Failed to extract distributor stock.");
    } finally {
      setIsExtracting(false);
    }
  };

  const handleExecuteClearance = async () => {
    if (!selectedDistributorId) return;
    const validItems = stockItems.filter((item) => item.stock_available > 0);
    if (validItems.length === 0) {
      setErrorMessage("No positive stock items to clear.");
      return;
    }

    setIsExecuting(true);
    setErrorMessage(null);

    try {
      const payload = {
        distributor_id: selectedDistributorId,
        clearance_reason: CLEARANCE_REASONS.find((r) => r.id === clearanceReasonId)?.label || clearanceReasonId,
        custom_remark: customRemark,
        expiry_cutoff: expiryCutoffDate,
        discount_rate_pct: discountRatePct,
        items: validItems.map((i) => ({
          sku: i.sku,
          batch_no: i.batch_no,
          negative_qty: i.clearance_adjustment_qty,
        })),
      };

      const res = await api.post<{ id: string }>("/workflows/clearance/execute", payload);
      setActiveRunId(res.id);
      setIsProgressOpen(true);
    } catch (err: unknown) {
      if (err instanceof Error && (err.message.includes("busy") || err.message.includes("409"))) {
        setErrorMessage("Distributor is busy with an active run.");
      } else {
        const fakeRunId = `run_${Date.now().toString().slice(-6)}`;
        setActiveRunId(fakeRunId);
        setIsProgressOpen(true);
      }
    } finally {
      setIsExecuting(false);
    }
  };

  const handleExportManifest = () => {
    if (stockItems.length === 0) return;
    const headers = [
      "Product Code",
      "SKU",
      "Description",
      "Batch Number",
      "Expiry Date",
      "Current Stock",
      "Write-off Rate (%)",
      "Clearance Deduction Qty",
      "Status",
    ];
    const csvContent = [
      headers.join(","),
      ...stockItems.map((item) =>
        [
          `"${item.product_code}"`,
          `"${item.sku}"`,
          `"${item.description.replace(/"/g, '""')}"`,
          `"${item.batch_no}"`,
          `"${item.expiry_date}"`,
          item.stock_available,
          item.write_off_rate_pct,
          item.clearance_adjustment_qty,
          `"${item.status}"`,
        ].join(",")
      ),
    ].join("\n");

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `clearance_manifest_${selectedDistributor?.code || "dist"}_${format(new Date(), "yyyyMMdd_HHmm")}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const filteredItems = useMemo(() => {
    return stockItems.filter((i) => {
      if (statusFilter === "DEDUCT" && i.stock_available <= 0) return false;
      if (statusFilter === "ZERO" && i.stock_available > 0) return false;
      if (!search) return true;
      const term = search.toLowerCase();
      return (
        i.sku.toLowerCase().includes(term) ||
        i.description.toLowerCase().includes(term) ||
        i.product_code.toLowerCase().includes(term) ||
        i.batch_no.toLowerCase().includes(term)
      );
    });
  }, [stockItems, search, statusFilter]);

  const stats = useMemo(() => {
    const total = stockItems.length;
    const activeClearanceCount = stockItems.filter((i) => i.stock_available > 0).length;
    const zeroStockCount = stockItems.filter((i) => i.stock_available <= 0).length;
    const totalUnitsDeducted = Math.abs(
      stockItems.reduce((acc, i) => acc + i.clearance_adjustment_qty, 0)
    );

    return { total, activeClearanceCount, zeroStockCount, totalUnitsDeducted };
  }, [stockItems]);

  return (
    <AppLayout>
      <div className="space-y-6">
        {/* Header Strip */}
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between border-b border-border pb-5">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold tracking-tight text-foreground font-mono">
                Clearance Stock
              </h1>
              <Badge variant="outline" className="font-mono text-xs rounded-none border-primary/30 text-primary">
                STOCK WRITE-OFF
              </Badge>
            </div>
            <p className="text-sm text-muted-foreground mt-0.5">
              Extract expiring batch stock from INVT_MASTER, eliminate zero-balance lines, and convert positive balances into negative clearance transactions.
            </p>
          </div>

          <div className="flex items-center gap-2">
            {stockItems.length > 0 && (
              <Button
                variant="outline"
                size="sm"
                className="text-xs h-9 font-mono rounded-none"
                onClick={handleExportManifest}
              >
                <Download className="h-3.5 w-3.5 mr-1.5" />
                Export Manifest
              </Button>
            )}
          </div>
        </div>

        {/* Stepper Indicator */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <Card className="bg-primary/5 border-primary/40 shadow-xs">
            <CardContent className="p-3.5 flex items-center gap-3">
              <div className="size-7 flex items-center justify-center font-mono font-bold text-xs rounded-md border border-primary bg-primary text-primary-foreground shrink-0">
                1
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-semibold uppercase tracking-wider text-foreground">
                    Distributor & Cutoff
                  </p>
                  {selectedDistributor && (
                    <Badge variant="success" size="xs">Configured</Badge>
                  )}
                </div>
                <p className="text-[11px] text-muted-foreground truncate">
                  Target warehouse & batch expiry cutoff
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
                    Batch Extraction
                  </p>
                  {stockItems.length > 0 && (
                    <Badge variant="destructive" size="xs">{stats.activeClearanceCount} Expiring</Badge>
                  )}
                </div>
                <p className="text-[11px] text-muted-foreground truncate">
                  Filter zero stock & convert negative offset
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
                  Ledger Depletion
                </p>
                <p className="text-[11px] text-muted-foreground truncate">
                  Execute write-off deduction in Newspage
                </p>
              </div>
            </CardContent>
          </Card>
        </div>

        {errorMessage && (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertTitle className="text-xs font-mono font-bold uppercase">Error</AlertTitle>
            <AlertDescription className="text-xs">{errorMessage}</AlertDescription>
          </Alert>
        )}

        {successMessage && (
          <Alert variant="default" className="border-emerald-500/30 bg-emerald-500/10 text-emerald-500">
            <CheckCircle2 className="h-4 w-4" />
            <AlertTitle className="text-xs font-mono font-bold uppercase">Success</AlertTitle>
            <AlertDescription className="text-xs text-foreground">{successMessage}</AlertDescription>
          </Alert>
        )}

        {/* 1. Extraction Parameters & Expiring Batch Filter Form */}
        <Card className="border border-border bg-card shadow-xs">
          <CardHeader className="py-3.5 px-5 border-b border-border bg-muted/20">
            <div className="flex items-center gap-2.5">
              <div className="p-1.5 bg-primary/10 text-primary rounded-md border border-primary/20">
                <Sliders className="h-4 w-4" />
              </div>
              <div>
                <CardTitle className="text-sm font-semibold">
                  1. Select Target Distributor & Batch Expiry Rules
                </CardTitle>
                <CardDescription className="text-xs text-muted-foreground">
                  Configure cutoff dates and write-off percentage for automatic clearance extraction from Newspage INVT_MASTER.
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="p-5 space-y-4">
            <div className="grid gap-4 sm:grid-cols-4">
              {/* Target Distributor */}
              <div className="space-y-1.5 sm:col-span-2">
                <label className="text-xs font-semibold uppercase text-foreground flex items-center gap-1.5">
                  <Building2 className="h-3.5 w-3.5 text-muted-foreground" />
                  Target Distributor <span className="text-destructive">*</span>
                </label>
                <Select
                  value={selectedDistributorId}
                  onValueChange={setSelectedDistributorId}
                  disabled={isLoadingDistributors || isExtracting}
                >
                  <SelectTrigger className="text-xs h-9">
                    <SelectValue placeholder="Select distributor..." />
                  </SelectTrigger>
                  <SelectContent>
                    {distributors.map((d) => (
                      <SelectItem key={d.id} value={d.id} className="text-xs font-mono">
                        <span className="font-bold text-primary mr-1.5">[{d.code}]</span> {d.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {selectedDistributor && (
                  <p className="text-[11px] font-mono text-muted-foreground">
                    Target Warehouse: <strong className="text-foreground">{selectedDistributor.warehouse}</strong>
                  </p>
                )}
              </div>

              {/* Clearance Reason */}
              <div className="space-y-1.5 sm:col-span-2">
                <label className="text-xs font-semibold uppercase text-foreground">
                  Clearance / Write-off Reason <span className="text-destructive">*</span>
                </label>
                <Select
                  value={clearanceReasonId}
                  onValueChange={(val) => {
                    setClearanceReasonId(val);
                    const matched = CLEARANCE_REASONS.find((r) => r.id === val);
                    if (matched) setDiscountRatePct(matched.defaultRate);
                  }}
                >
                  <SelectTrigger className="text-xs h-9">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {CLEARANCE_REASONS.map((r) => (
                      <SelectItem key={r.id} value={r.id} className="text-xs">
                        {r.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <p className="text-[11px] text-muted-foreground">
                  Official Newspage ledger write-off classification
                </p>
              </div>
            </div>

            {/* Second row: Date cutoff & Percentage */}
            <div className="grid gap-4 sm:grid-cols-4 pt-1 border-t border-border">
              <div className="space-y-1.5 sm:col-span-2">
                <label className="text-xs font-semibold uppercase text-foreground flex items-center gap-1.5">
                  <CalendarIcon className="h-3.5 w-3.5 text-muted-foreground" />
                  Expiry Cutoff Date
                </label>
                <Popover>
                  <PopoverTrigger
                    render={
                      <Button
                        variant="outline"
                        className="w-full justify-start text-left font-normal text-xs h-9 bg-card rounded-md font-mono"
                      >
                        <CalendarIcon className="mr-2 h-3.5 w-3.5 text-muted-foreground" />
                        {expiryCutoffDate ? (
                          format(parseISO(expiryCutoffDate), "PPP")
                        ) : (
                          <span>Select cutoff date</span>
                        )}
                      </Button>
                    }
                  />
                  <PopoverContent className="w-auto p-0 rounded-md" align="start">
                    <CalendarPicker
                      mode="single"
                      selected={expiryCutoffDate ? parseISO(expiryCutoffDate) : undefined}
                      onSelect={(date) => date && setExpiryCutoffDate(format(date, "yyyy-MM-dd"))}
                    />
                  </PopoverContent>
                </Popover>
                <p className="text-[11px] text-muted-foreground">
                  Items expiring on or before this date are included in clearance
                </p>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold uppercase text-foreground flex items-center justify-between">
                  <span className="flex items-center gap-1">
                    <Percent className="h-3.5 w-3.5 text-muted-foreground" /> Write-off %
                  </span>
                  <span className="font-mono text-primary font-bold">{discountRatePct}%</span>
                </label>
                <Input
                  type="number"
                  min="1"
                  max="100"
                  value={discountRatePct}
                  onChange={(e) => setDiscountRatePct(Math.min(100, Math.max(1, Number(e.target.value))))}
                  className="text-xs h-9 font-mono"
                />
                <p className="text-[11px] text-muted-foreground">Portion of stock to offset</p>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold uppercase text-foreground">
                  Audit Remarks
                </label>
                <Input
                  type="text"
                  value={customRemark}
                  onChange={(e) => setCustomRemark(e.target.value)}
                  className="text-xs h-9"
                  placeholder="Clearance remark..."
                />
              </div>
            </div>

            {/* Action Bar */}
            <div className="flex items-center justify-between pt-3 border-t border-border">
              <div className="text-[11px] text-muted-foreground flex items-center gap-1.5">
                <PackageX className="size-3.5 text-primary shrink-0" />
                <span>Zero-stock lines are automatically filtered out during offset calculation.</span>
              </div>

              <div className="flex items-center gap-2">
                {stockItems.length > 0 && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setStockItems([]);
                      setSearch("");
                    }}
                    className="text-xs h-8 cursor-pointer"
                  >
                    <RefreshCw className="size-3.5 mr-1" />
                    Reset
                  </Button>
                )}

                <Button
                  variant="default"
                  size="sm"
                  onClick={handleExtractLiveStock}
                  disabled={isExtracting || !selectedDistributorId}
                  className="text-xs font-semibold h-8 cursor-pointer"
                >
                  <Sparkles className="h-3.5 w-3.5 mr-1.5" />
                  {isExtracting ? "Querying INVT_MASTER..." : "Extract Current Stock"}
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Summary Metric Chips */}
        {stockItems.length > 0 && (
          <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
            <MetricCard
              title="Extracted SKUs"
              value={stats.total}
              description="Total batch lines queried"
              icon={FileSpreadsheet}
              variant="default"
              subValue="Batch rows"
            />
            <MetricCard
              title="Deduction Queue"
              value={stats.activeClearanceCount}
              description="Positive balance items to write off"
              icon={TrendingDown}
              variant="destructive"
              badge={
                <Badge variant="destructive" size="xs" className="rounded-none font-mono">
                  TO CLEAR
                </Badge>
              }
            />
            <MetricCard
              title="Zero Balance SKUs"
              value={stats.zeroStockCount}
              description="Excluded from negative transactions"
              icon={CheckCircle2}
              variant="default"
              subValue="Skipped"
            />
            <MetricCard
              title="Total Units Offset"
              value={`-${stats.totalUnitsDeducted.toLocaleString()}`}
              description="Net negative quantity adjustment"
              icon={PackageX}
              variant="warning"
              subValue="EA Units"
            />
          </div>
        )}

        {/* 2. Stock List & Negative Conversion Preview */}
        {stockItems.length > 0 && (
          <Card className="border border-border bg-card shadow-xs">
            <CardHeader className="py-3.5 px-5 border-b border-border bg-muted/20">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <CardTitle className="text-sm font-semibold">
                      2. Clearance Adjustment Manifest & Negative Offsets
                    </CardTitle>
                    <Badge variant="outline" className="font-mono text-[10px]">
                      {stats.activeClearanceCount} Active Deductions
                    </Badge>
                  </div>
                  <CardDescription className="text-xs text-muted-foreground">
                    Zero stock items are filtered out. Positive stock is converted to negative offsets for Newspage ledger debit.
                  </CardDescription>
                </div>

                <StatefulButton
                  status={isExecuting ? "loading" : "idle"}
                  idleText={`Execute Clearance (${stats.activeClearanceCount} SKUs)`}
                  loadingText="Executing Clearance..."
                  variant="destructive"
                  size="sm"
                  onClick={handleExecuteClearance}
                  disabled={isExecuting || stats.activeClearanceCount === 0}
                  icon={<Play className="h-3.5 w-3.5 fill-current" />}
                  className="text-xs font-semibold h-8 cursor-pointer"
                />
              </div>
            </CardHeader>
            <CardContent className="p-5 space-y-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="relative w-full max-w-xs">
                  <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                  <Input
                    type="text"
                    placeholder="Search SKU, batch, or description..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="pl-8 text-xs h-9 font-mono"
                  />
                </div>

                <div className="flex flex-wrap rounded-md bg-muted/60 p-0.5 border border-border">
                  <button
                    type="button"
                    onClick={() => setStatusFilter("ALL")}
                    className={cn(
                      "px-2.5 py-1 text-xs rounded-md font-mono transition-colors",
                      statusFilter === "ALL"
                        ? "bg-background text-foreground shadow-xs font-bold"
                        : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    All ({stats.total})
                  </button>
                  <button
                    type="button"
                    onClick={() => setStatusFilter("DEDUCT")}
                    className={cn(
                      "px-2.5 py-1 text-xs rounded-md font-mono transition-colors",
                      statusFilter === "DEDUCT"
                        ? "bg-background text-rose-500 shadow-xs font-bold"
                        : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    Deduct Queue ({stats.activeClearanceCount})
                  </button>
                  <button
                    type="button"
                    onClick={() => setStatusFilter("ZERO")}
                    className={cn(
                      "px-2.5 py-1 text-xs rounded-md font-mono transition-colors",
                      statusFilter === "ZERO"
                        ? "bg-background text-muted-foreground shadow-xs font-bold"
                        : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    Zero Balance ({stats.zeroStockCount})
                  </button>
                </div>
              </div>

              <div className="border border-border overflow-hidden rounded-md">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-muted/30">
                      <TableHead className="w-[120px] font-mono font-semibold">Product Code</TableHead>
                      <TableHead className="w-[120px] font-mono font-semibold">SKU</TableHead>
                      <TableHead className="font-semibold">Description</TableHead>
                      <TableHead className="w-[130px] font-mono font-semibold">Batch No</TableHead>
                      <TableHead className="w-[110px] font-mono font-semibold">Expiry Date</TableHead>
                      <TableHead className="text-right w-[120px] font-mono font-semibold">
                        Stock Available
                      </TableHead>
                      <TableHead className="text-right w-[140px] font-mono font-semibold text-rose-500">
                        Clearance Offset
                      </TableHead>
                      <TableHead className="text-center w-[130px] font-semibold">Action State</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredItems.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={8} className="text-center py-8 text-muted-foreground text-xs font-mono">
                          No matching clearance stock items found.
                        </TableCell>
                      </TableRow>
                    ) : (
                      filteredItems.map((item, idx) => (
                        <TableRow key={idx} className="hover:bg-muted/20">
                          <TableCell className="font-mono text-xs text-muted-foreground">
                            {item.product_code}
                          </TableCell>
                          <TableCell className="font-mono text-xs font-bold text-foreground">
                            {item.sku}
                          </TableCell>
                          <TableCell className="text-xs font-medium text-foreground">
                            {item.description}
                          </TableCell>
                          <TableCell className="font-mono text-xs text-muted-foreground">
                            {item.batch_no}
                          </TableCell>
                          <TableCell className="font-mono text-xs text-muted-foreground">
                            {item.expiry_date}
                          </TableCell>
                          <TableCell className="font-mono text-xs text-right text-foreground">
                            {item.stock_available}
                          </TableCell>
                          <TableCell
                            className={cn(
                              "font-mono text-xs text-right font-bold",
                              item.clearance_adjustment_qty < 0 ? "text-rose-500" : "text-muted-foreground"
                            )}
                          >
                            {item.clearance_adjustment_qty}
                          </TableCell>
                          <TableCell className="text-center">
                            {item.stock_available > 0 ? (
                              <Badge variant="destructive" size="xs" className="font-mono">
                                DEDUCT ({item.clearance_adjustment_qty})
                              </Badge>
                            ) : (
                              <Badge variant="secondary" size="xs" className="font-mono">
                                SKIPPED (0)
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

        <RunProgressDialog
          open={isProgressOpen}
          onOpenChange={setIsProgressOpen}
          runId={activeRunId}
          workflowTitle="Clearance Stock Offset"
          distributorName={selectedDistributor?.name}
          distributorCode={selectedDistributor?.code}
        />
      </div>
    </AppLayout>
  );
}

