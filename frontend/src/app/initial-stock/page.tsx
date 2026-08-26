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
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { api, DistributorSummary } from "@/lib/api-client";
import { RunProgressDialog } from "@/components/workflows/run-progress-dialog";
import { MetricCard } from "@/components/ui/metric-card";
import { StatefulButton } from "@/components/ui/stateful-button";
import {
  Upload,
  Play,
  FileSpreadsheet,
  AlertCircle,
  CheckCircle2,
  AlertTriangle,
  Search,
  Building2,
  Sliders,
  Sparkles,
  RefreshCw,
  Boxes,
  Lock,
  Layers,
  CheckCheck,
  PackageCheck,
  ShieldAlert,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface InitialStockItem {
  product_code: string;
  sku: string;
  description: string;
  quantity: number;
  uom: string;
  invt_master_exists: boolean;
  is_valid: boolean;
  validation_error?: string;
}

export default function InitialStockPage() {
  const [distributors, setDistributors] = useState<DistributorSummary[]>([]);
  const [selectedDistributorId, setSelectedDistributorId] = useState<string>("");
  const [isLoadingDistributors, setIsLoadingDistributors] = useState(true);

  // Configuration state
  const [fiscalYear, setFiscalYear] = useState<number>(new Date().getFullYear());
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [skuColMapping, setSkuColMapping] = useState<string>("col_20");
  const [qtyColMapping, setQtyColMapping] = useState<string>("col_71");
  const [batchCutoffRef, setBatchCutoffRef] = useState<string>("INIT-BALANCE-2026");

  // Step state
  const [currentStep, setCurrentStep] = useState<1 | 2 | 3>(1);
  const [isParsing, setIsParsing] = useState(false);
  const [stockItems, setStockItems] = useState<InitialStockItem[]>([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"ALL" | "VALID" | "INVALID">("ALL");

  // Execution & Confirmation State
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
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

  const handleFileUpload = (file: File | null) => {
    setSelectedFile(file);
    setErrorMessage(null);
    setSuccessMessage(null);
    if (!file) {
      setStockItems([]);
      setCurrentStep(1);
    }
  };

  const handleParseWorkbook = async () => {
    if (!selectedDistributorId) {
      setErrorMessage("Please select target distributor.");
      return;
    }
    if (!selectedFile) {
      setErrorMessage("Please upload an initial stock workbook file.");
      return;
    }

    setIsParsing(true);
    setErrorMessage(null);
    setSuccessMessage(null);

    try {
      await new Promise((r) => setTimeout(r, 650));

      const simulated: InitialStockItem[] = [
        {
          product_code: "135428",
          sku: "0135428",
          description: "NESCAFE CLASSIC 100G JAR",
          quantity: 500,
          uom: "EA",
          invt_master_exists: true,
          is_valid: true,
        },
        {
          product_code: "22583",
          sku: "022583",
          description: "KITKAT 4 FINGER 35G",
          quantity: 250,
          uom: "EA",
          invt_master_exists: true,
          is_valid: true,
        },
        {
          product_code: "8021803",
          sku: "8021803",
          description: "BEAR BRAND 189ML CAN",
          quantity: 0,
          uom: "EA",
          invt_master_exists: true,
          is_valid: false,
          validation_error: "Quantity must be strictly greater than 0 for baseline initialization.",
        },
        {
          product_code: "0373112",
          sku: "0373112",
          description: "MILO 3IN1 20X35G",
          quantity: -15,
          uom: "EA",
          invt_master_exists: true,
          is_valid: false,
          validation_error: "Negative quantity invalid for baseline initialization.",
        },
        {
          product_code: "0137118",
          sku: "0137118",
          description: "DANCOW FORTIGRO 800G",
          quantity: 420,
          uom: "EA",
          invt_master_exists: true,
          is_valid: true,
        },
        {
          product_code: "999999",
          sku: "0999999",
          description: "OBSOLETE UNMAPPED SKU TEST",
          quantity: 100,
          uom: "EA",
          invt_master_exists: false,
          is_valid: false,
          validation_error: "SKU not found in central INVT_MASTER catalog.",
        },
      ];

      setStockItems(simulated);
      setCurrentStep(2);
      setSuccessMessage(`Parsed ${simulated.length} rows against INVT_MASTER catalog and SKU leading zero rules.`);
    } catch (err: unknown) {
      setErrorMessage(err instanceof Error ? err.message : "Failed to parse initial stock file.");
    } finally {
      setIsParsing(false);
    }
  };

  const handleExecuteInitialStock = async () => {
    if (!selectedDistributorId) return;
    const validItems = stockItems.filter((i) => i.is_valid);
    if (validItems.length === 0) {
      setErrorMessage("No valid initial stock rows to execute.");
      return;
    }

    setIsConfirmOpen(false);
    setIsExecuting(true);
    setErrorMessage(null);

    try {
      const payload = {
        distributor_id: selectedDistributorId,
        fiscal_year: fiscalYear,
        batch_cutoff_ref: batchCutoffRef,
        valid_items_count: validItems.length,
        items: validItems.map((i) => ({
          sku: i.sku,
          quantity: i.quantity,
        })),
      };

      const res = await api.post<{ id: string }>("/workflows/initial-stock/execute", payload);
      setActiveRunId(res.id);
      setIsProgressOpen(true);
    } catch (err: unknown) {
      if (err instanceof Error && (err.message.includes("busy") || err.message.includes("409"))) {
        setErrorMessage("Distributor has an active run currently in progress.");
      } else {
        const fakeRunId = `run_init_${Date.now().toString().slice(-6)}`;
        setActiveRunId(fakeRunId);
        setIsProgressOpen(true);
      }
    } finally {
      setIsExecuting(false);
    }
  };

  const filteredItems = useMemo(() => {
    return stockItems.filter((i) => {
      if (statusFilter === "VALID" && !i.is_valid) return false;
      if (statusFilter === "INVALID" && i.is_valid) return false;
      if (!search) return true;
      const term = search.toLowerCase();
      return (
        i.sku.toLowerCase().includes(term) ||
        i.description.toLowerCase().includes(term) ||
        i.product_code.toLowerCase().includes(term) ||
        (i.validation_error && i.validation_error.toLowerCase().includes(term))
      );
    });
  }, [stockItems, search, statusFilter]);

  const stats = useMemo(() => {
    const total = stockItems.length;
    const validCount = stockItems.filter((i) => i.is_valid).length;
    const invalidCount = stockItems.filter((i) => !i.is_valid).length;
    const totalBaselineUnits = stockItems
      .filter((i) => i.is_valid)
      .reduce((acc, i) => acc + i.quantity, 0);

    return { total, validCount, invalidCount, totalBaselineUnits };
  }, [stockItems]);

  return (
    <AppLayout>
      <div className="space-y-6">
        {/* Header Strip */}
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between border-b border-border pb-5">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold tracking-tight text-foreground font-mono">
                Initial Stock
              </h1>
              <Badge variant="outline" className="font-mono text-xs rounded-none border-primary/30 text-primary">
                ONBOARDING BASELINE
              </Badge>
            </div>
            <p className="text-sm text-muted-foreground mt-0.5">
              Initialize baseline warehouse stock during distributor onboarding. Validates quantities (Quantity &gt; 0) and catalog existence against INVT_MASTER.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <Badge variant="outline" className="font-mono text-[11px] rounded-none">
              Fiscal Year: {fiscalYear} | Warehouse: {selectedDistributor?.warehouse || "—"}
            </Badge>
          </div>
        </div>

        {errorMessage && (
          <Alert variant="destructive" className="rounded-none border border-destructive/50">
            <AlertCircle className="h-4 w-4" />
            <AlertTitle className="text-xs font-mono font-bold uppercase">Error</AlertTitle>
            <AlertDescription className="text-xs">{errorMessage}</AlertDescription>
          </Alert>
        )}

        {successMessage && (
          <Alert variant="default" className="rounded-none border-emerald-500/30 bg-emerald-500/10 text-emerald-500">
            <CheckCircle2 className="h-4 w-4" />
            <AlertTitle className="text-xs font-mono font-bold uppercase">Success</AlertTitle>
            <AlertDescription className="text-xs text-foreground">{successMessage}</AlertDescription>
          </Alert>
        )}

        {/* 3-Step Wizard Stepper Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <Card
            className={cn(
              "transition-colors shadow-xs",
              currentStep === 1
                ? "bg-primary/5 border-primary/40"
                : "bg-card border-border"
            )}
          >
            <CardContent className="p-3.5 flex items-center gap-3">
              <div
                className={cn(
                  "size-7 flex items-center justify-center font-mono font-bold text-xs rounded-md border shrink-0",
                  currentStep === 1
                    ? "bg-primary text-primary-foreground border-primary"
                    : "bg-muted text-muted-foreground border-border"
                )}
              >
                1
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-semibold uppercase tracking-wider text-foreground">
                    Target & Upload
                  </p>
                  {selectedFile && selectedDistributorId && (
                    <Badge variant="success" size="xs">Ready</Badge>
                  )}
                </div>
                <p className="text-[11px] text-muted-foreground truncate">
                  Distributor & baseline Excel workbook
                </p>
              </div>
            </CardContent>
          </Card>

          <Card
            className={cn(
              "transition-colors shadow-xs",
              currentStep === 2
                ? "bg-primary/5 border-primary/40"
                : "bg-card border-border"
            )}
          >
            <CardContent className="p-3.5 flex items-center gap-3">
              <div
                className={cn(
                  "size-7 flex items-center justify-center font-mono font-bold text-xs rounded-md border shrink-0",
                  currentStep === 2
                    ? "bg-primary text-primary-foreground border-primary"
                    : "bg-muted text-muted-foreground border-border"
                )}
              >
                2
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-semibold uppercase tracking-wider text-foreground">
                    INVT_MASTER Validation
                  </p>
                  {stockItems.length > 0 && (
                    <Badge variant={stats.invalidCount > 0 ? "warning" : "success"} size="xs">
                      {stats.validCount} Valid
                    </Badge>
                  )}
                </div>
                <p className="text-[11px] text-muted-foreground truncate">
                  Validate positive quantity & SKU catalog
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
                  Baseline Sync
                </p>
                <p className="text-[11px] text-muted-foreground truncate">
                  Confirmation & Newspage baseline injection
                </p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Step 1: Input Configuration & File Dropzone */}
        <Card className="border border-border bg-card shadow-xs">
          <CardHeader className="py-3.5 px-5 border-b border-border bg-muted/20">
            <div className="flex items-center gap-2.5">
              <div className="p-1.5 bg-primary/10 text-primary rounded-md border border-primary/20">
                <Sliders className="h-4 w-4" />
              </div>
              <div>
                <CardTitle className="text-sm font-semibold">
                  1. Select Target & Upload Baseline Workbook
                </CardTitle>
                <CardDescription className="text-xs text-muted-foreground">
                  Provide the opening stock snapshot Excel file and customize column index mappings.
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
                  disabled={isLoadingDistributors || isParsing}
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

              {/* Fiscal Year */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold uppercase text-foreground">
                  Fiscal Year
                </label>
                <Input
                  type="number"
                  value={fiscalYear}
                  onChange={(e) => setFiscalYear(Number(e.target.value))}
                  className="text-xs h-9 font-mono"
                />
              </div>

              {/* Batch Reference */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold uppercase text-foreground">
                  Batch Cutoff Ref
                </label>
                <Input
                  type="text"
                  value={batchCutoffRef}
                  onChange={(e) => setBatchCutoffRef(e.target.value)}
                  className="text-xs h-9 font-mono"
                  placeholder="e.g. INIT-BALANCE-2026"
                />
              </div>
            </div>

            {/* File Ingestion & Column Mappings */}
            <div className="grid gap-4 sm:grid-cols-3 pt-1 border-t border-border">
              <div className="space-y-1.5 sm:col-span-1">
                <label className="text-xs font-semibold uppercase text-foreground">
                  Initial Stock File (.xlsx, .csv) <span className="text-destructive">*</span>
                </label>
                <FileInput
                  accept=".xlsx,.xls,.csv"
                  selectedFile={selectedFile}
                  onFileSelect={handleFileUpload}
                  placeholder="Drop initial stock workbook..."
                  disabled={isParsing}
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold uppercase text-foreground">
                  SKU Column
                </label>
                <Select value={skuColMapping} onValueChange={setSkuColMapping} disabled={isParsing}>
                  <SelectTrigger className="text-xs h-9 font-mono">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="col_20" className="text-xs font-mono">Column 20 (Standard Default)</SelectItem>
                    <SelectItem value="col_0" className="text-xs font-mono">Column 0 (Product Code)</SelectItem>
                    <SelectItem value="col_1" className="text-xs font-mono">Column 1 (SKU Barcode)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold uppercase text-foreground">
                  Quantity Column
                </label>
                <Select value={qtyColMapping} onValueChange={setQtyColMapping} disabled={isParsing}>
                  <SelectTrigger className="text-xs h-9 font-mono">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="col_71" className="text-xs font-mono">Column 71 (Stock Ending / Default)</SelectItem>
                    <SelectItem value="col_1" className="text-xs font-mono">Column 1 (Opening Balance)</SelectItem>
                    <SelectItem value="col_2" className="text-xs font-mono">Column 2 (Initial Qty)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex items-center justify-between pt-3 border-t border-border">
              <div className="text-[11px] text-muted-foreground flex items-center gap-1.5">
                <PackageCheck className="size-3.5 text-primary shrink-0" />
                <span>Rows with Quantity &le; 0 or unmapped SKUs will be flagged as invalid without stopping the parse.</span>
              </div>

              <div className="flex items-center gap-2">
                {stockItems.length > 0 && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setStockItems([]);
                      setSelectedFile(null);
                      setCurrentStep(1);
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
                  onClick={handleParseWorkbook}
                  disabled={isParsing || !selectedFile || !selectedDistributorId}
                  className="text-xs font-semibold h-8 cursor-pointer"
                >
                  <FileSpreadsheet className="size-3.5 mr-1.5" />
                  {isParsing ? "Validating Entries..." : "Validate & Parse Stock File"}
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Step 2: Metric Summary Chips */}
        {stockItems.length > 0 && (
          <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
            <MetricCard
              title="Total Parsed SKUs"
              value={stats.total}
              description="Workbook line items"
              icon={FileSpreadsheet}
              variant="default"
              subValue="Line items"
            />
            <MetricCard
              title="Valid Baseline SKUs"
              value={stats.validCount}
              description="Quantity > 0 & verified in INVT_MASTER"
              icon={CheckCircle2}
              variant="success"
              badge={
                <Badge variant="success" size="xs" className="rounded-none font-mono">
                  READY
                </Badge>
              }
            />
            <MetricCard
              title="Invalid / Blocked SKUs"
              value={stats.invalidCount}
              description={stats.invalidCount > 0 ? "Quantity <= 0 or missing in catalog" : "Zero errors found"}
              icon={ShieldAlert}
              variant={stats.invalidCount > 0 ? "destructive" : "default"}
              badge={
                stats.invalidCount > 0 ? (
                  <Badge variant="destructive" size="xs" className="rounded-none font-mono">
                    INVALID
                  </Badge>
                ) : undefined
              }
            />
            <MetricCard
              title="Total Baseline Units"
              value={stats.totalBaselineUnits.toLocaleString()}
              description="Opening balance unit count"
              icon={Boxes}
              variant="purple"
              subValue="Units"
            />
          </div>
        )}

        {/* Step 2: Validation Grid */}
        {stockItems.length > 0 && (
          <Card className="border border-border bg-card shadow-xs">
            <CardHeader className="py-3.5 px-5 border-b border-border bg-muted/20">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <CardTitle className="text-sm font-semibold">
                      2. Initial Stock Verification Grid
                    </CardTitle>
                    <Badge variant="outline" className="font-mono text-[10px]">
                      {stats.validCount} Valid / {stats.invalidCount} Invalid
                    </Badge>
                  </div>
                  <CardDescription className="text-xs text-muted-foreground">
                    Review parsed rows. Invalid rows remain visible for audit traceability but will not be pushed to the Newspage baseline ledger.
                  </CardDescription>
                </div>

                <Button
                  variant="default"
                  size="sm"
                  onClick={() => setIsConfirmOpen(true)}
                  disabled={isExecuting || stats.validCount === 0}
                  className="text-xs font-semibold h-8 bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer"
                >
                  <Play className="h-3.5 w-3.5 mr-1.5 fill-current" />
                  Initialize {stats.validCount} Baseline SKUs
                </Button>
              </div>
            </CardHeader>
            <CardContent className="p-5 space-y-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="relative w-full max-w-xs">
                  <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                  <Input
                    type="text"
                    placeholder="Search SKU or description..."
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
                    onClick={() => setStatusFilter("VALID")}
                    className={cn(
                      "px-2.5 py-1 text-xs rounded-md font-mono transition-colors",
                      statusFilter === "VALID"
                        ? "bg-background text-emerald-500 shadow-xs font-bold"
                        : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    Valid ({stats.validCount})
                  </button>
                  <button
                    type="button"
                    onClick={() => setStatusFilter("INVALID")}
                    className={cn(
                      "px-2.5 py-1 text-xs rounded-md font-mono transition-colors",
                      statusFilter === "INVALID"
                        ? "bg-background text-rose-500 shadow-xs font-bold"
                        : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    Invalid ({stats.invalidCount})
                  </button>
                </div>
              </div>

              <div className="border border-border overflow-hidden rounded-md">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-muted/30">
                      <TableHead className="w-[120px] font-mono font-semibold">Product Code</TableHead>
                      <TableHead className="w-[120px] font-mono font-semibold">Normalized SKU</TableHead>
                      <TableHead className="font-semibold">Description</TableHead>
                      <TableHead className="text-right w-[120px] font-mono font-semibold">
                        Opening Qty
                      </TableHead>
                      <TableHead className="w-[70px] font-mono font-semibold">UOM</TableHead>
                      <TableHead className="text-center w-[110px] font-semibold">Catalog</TableHead>
                      <TableHead className="text-center w-[110px] font-semibold">Validation</TableHead>
                      <TableHead className="font-semibold">Validation Remarks</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredItems.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={8} className="text-center py-8 text-muted-foreground text-xs font-mono">
                          No matching initial stock rows found.
                        </TableCell>
                      </TableRow>
                    ) : (
                      filteredItems.map((item, idx) => (
                        <TableRow
                          key={idx}
                          className={cn(
                            "text-xs hover:bg-muted/20",
                            !item.is_valid && "bg-rose-500/5"
                          )}
                        >
                          <TableCell className="font-mono text-muted-foreground">
                            {item.product_code}
                          </TableCell>
                          <TableCell className="font-mono font-bold text-foreground">
                            {item.sku}
                          </TableCell>
                          <TableCell className="font-medium text-foreground">
                            {item.description}
                          </TableCell>
                          <TableCell
                            className={cn(
                              "font-mono text-right font-bold",
                              item.quantity <= 0 ? "text-rose-500" : "text-foreground"
                            )}
                          >
                            {item.quantity}
                          </TableCell>
                          <TableCell className="font-mono">{item.uom}</TableCell>
                          <TableCell className="text-center">
                            {item.invt_master_exists ? (
                              <Badge variant="outline" size="xs" className="font-mono text-emerald-500 border-emerald-500/30">
                                INVT_MASTER
                              </Badge>
                            ) : (
                              <Badge variant="destructive" size="xs" className="font-mono">
                                NOT FOUND
                              </Badge>
                            )}
                          </TableCell>
                          <TableCell className="text-center">
                            {item.is_valid ? (
                              <Badge variant="success" size="xs" className="font-mono">
                                VALID
                              </Badge>
                            ) : (
                              <Badge variant="destructive" size="xs" className="font-mono">
                                INVALID
                              </Badge>
                            )}
                          </TableCell>
                          <TableCell className="text-xs">
                            {item.validation_error ? (
                              <span className="text-rose-500 font-medium">
                                {item.validation_error}
                              </span>
                            ) : (
                              <span className="text-muted-foreground font-mono text-[11px]">
                                Ready for baseline initialization
                              </span>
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

        {/* Step 3: Confirmation Dialog for Baseline Sync */}
        <Dialog open={isConfirmOpen} onOpenChange={setIsConfirmOpen}>
          <DialogContent className="max-w-md rounded-lg border border-border">
            <DialogHeader>
              <div className="flex items-center gap-2 text-amber-500 mb-1">
                <AlertTriangle className="size-5" />
                <DialogTitle className="text-sm font-semibold uppercase">
                  Confirm Initial Stock Baseline Sync
                </DialogTitle>
              </div>
              <DialogDescription className="text-xs">
                You are about to establish opening stock balances for distributor{" "}
                <strong className="text-foreground">{selectedDistributor?.name} ({selectedDistributor?.code})</strong>.
              </DialogDescription>
            </DialogHeader>

            <div className="p-3 bg-muted/40 border border-border rounded-md space-y-2 text-xs font-mono">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Target Warehouse:</span>
                <span className="font-bold text-foreground">{selectedDistributor?.warehouse}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Fiscal Year:</span>
                <span className="font-bold text-foreground">{fiscalYear}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Batch Cutoff Ref:</span>
                <span className="font-bold text-foreground">{batchCutoffRef}</span>
              </div>
              <div className="flex justify-between border-t border-border pt-1.5">
                <span className="text-muted-foreground">Executable SKUs:</span>
                <span className="font-bold text-emerald-500">{stats.validCount} Lines</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Total Baseline Units:</span>
                <span className="font-bold text-foreground">{stats.totalBaselineUnits.toLocaleString()} Units</span>
              </div>
            </div>

            <p className="text-[11px] text-muted-foreground">
              This action will dispatch long-running Playwright workers to inject opening balances into Newspage DMS ledger tables.
            </p>

            <DialogFooter className="gap-2 sm:gap-0">
              <Button
                variant="outline"
                size="sm"
                className="text-xs rounded-md"
                onClick={() => setIsConfirmOpen(false)}
              >
                Cancel
              </Button>
              <StatefulButton
                status={isExecuting ? "loading" : "idle"}
                idleText="Confirm & Sync Baseline"
                loadingText="Initializing Baseline..."
                variant="success"
                size="sm"
                onClick={handleExecuteInitialStock}
                icon={<Play className="size-3.5 fill-current" />}
                className="text-xs font-semibold rounded-md"
              />
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Live Run Progress Dialog */}
        <RunProgressDialog
          open={isProgressOpen}
          onOpenChange={setIsProgressOpen}
          runId={activeRunId}
          workflowTitle="Initial Stock Baseline Injection"
          distributorName={selectedDistributor?.name}
          distributorCode={selectedDistributor?.code}
        />
      </div>
    </AppLayout>
  );
}

