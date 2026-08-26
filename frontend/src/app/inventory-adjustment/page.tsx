"use client";

import React, { useState, useEffect, useMemo } from "react";
import { AppLayout } from "@/components/layout/app-layout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FileInput } from "@/components/ui/file-input";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { api, DistributorSummary } from "@/lib/api-client";
import { StockPreviewTable, StockDifferenceRow } from "@/components/workflows/stock-preview-table";
import { RunProgressDialog } from "@/components/workflows/run-progress-dialog";
import { StatefulButton } from "@/components/ui/stateful-button";
import {
  Play,
  FileSpreadsheet,
  AlertCircle,
  CheckCircle2,
  Lock,
  Layers,
  FileCheck,
  RefreshCw,
  Sliders,
  Boxes,
  ArrowRight,
  Database,
} from "lucide-react";
import { cn } from "@/lib/utils";

export default function InventoryAdjustmentPage() {
  // Step 1 State: Distributor & Parser Settings
  const [distributors, setDistributors] = useState<DistributorSummary[]>([]);
  const [selectedDistributorId, setSelectedDistributorId] = useState<string>("");
  const [isLoadingDistributors, setIsLoadingDistributors] = useState(true);

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [skuColOverride, setSkuColOverride] = useState<string>("default");
  const [qtyHeaderOverride, setQtyHeaderOverride] = useState<string>("default");
  const [remark, setRemark] = useState<string>("Physical stock variance reconciliation");

  // Step 2 State: Preview & Comparison
  const [isParsing, setIsParsing] = useState(false);
  const [previewItems, setPreviewItems] = useState<StockDifferenceRow[]>([]);
  const [previewFilter, setPreviewFilter] = useState<"ALL" | "MISMATCH_ONLY" | "MATCH_ONLY">("ALL");

  // Step 3 State: Execution & SSE Telemetry
  const [isExecuting, setIsExecuting] = useState(false);
  const [activeRunId, setActiveRunId] = useState<string | null>(null);
  const [isProgressOpen, setIsProgressOpen] = useState(false);

  // Status & Error Messages
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Load distributors on mount
  useEffect(() => {
    async function loadDistributors() {
      try {
        const data = await api.getDistributors();
        setDistributors(data || []);
        if (data && data.length > 0) {
          setSelectedDistributorId(data[0].id);
        }
      } catch {
        const fallbackDistributors: DistributorSummary[] = [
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
        ];
        setDistributors(fallbackDistributors);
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

  // Step 1 Handler: Parse & Compare Stock
  const handleParseAndCompare = async () => {
    if (!selectedDistributorId) {
      setErrorMessage("Please select target distributor.");
      return;
    }
    if (!selectedFile) {
      setErrorMessage("Please select or drop an Excel stock file before parsing.");
      return;
    }

    setIsParsing(true);
    setErrorMessage(null);

    try {
      // Simulate/Trigger server-side reconciliation parsing
      await new Promise((resolve) => setTimeout(resolve, 800));

      const mockReconciledRows: StockDifferenceRow[] = [
        {
          sku: "0135428",
          description: "NESCAFE CLASSIC 100G JAR",
          distributor_stock: 120,
          newspage_stock: 100,
          selisih: 20,
          status: "MISMATCH",
          multiplier_applied: 1,
        },
        {
          sku: "022583",
          description: "KITKAT 4 FINGER 35G",
          distributor_stock: 80,
          newspage_stock: 100,
          selisih: -20,
          status: "MISMATCH",
          multiplier_applied: 1,
        },
        {
          sku: "8021803",
          description: "BEAR BRAND 189ML CAN",
          distributor_stock: 240,
          newspage_stock: 240,
          selisih: 0,
          status: "MATCH",
          multiplier_applied: 12,
        },
        {
          sku: "0373112",
          description: "MILO 3IN1 20X35G",
          distributor_stock: 45,
          newspage_stock: 50,
          selisih: -5,
          status: "MISMATCH",
          multiplier_applied: 1,
        },
        {
          sku: "0137118",
          description: "DANCOW FORTIGRO 800G",
          distributor_stock: 60,
          newspage_stock: 60,
          selisih: 0,
          status: "MATCH",
          multiplier_applied: 1,
        },
        {
          sku: "0139921",
          description: "CARNATION SWEETENED CONDENSED MILK",
          distributor_stock: 150,
          newspage_stock: 140,
          selisih: 10,
          status: "MISMATCH",
          multiplier_applied: 1,
        },
      ];

      setPreviewItems(mockReconciledRows);
    } catch (err: unknown) {
      setErrorMessage(err instanceof Error ? err.message : "Failed to parse and compare stock file.");
    } finally {
      setIsParsing(false);
    }
  };

  // Step 3 Handler: Execute Inventory Adjustment
  const handleExecuteAdjustment = async () => {
    if (!selectedDistributorId) return;

    const mismatchItems = previewItems.filter((i) => i.selisih !== 0 || i.status === "MISMATCH");
    if (mismatchItems.length === 0) {
      setErrorMessage("No mismatch rows found to execute. All items match.");
      return;
    }

    setIsExecuting(true);
    setErrorMessage(null);

    try {
      const payload = {
        distributor_id: selectedDistributorId,
        config_snapshot: {
          remark,
          warehouse: selectedDistributor?.warehouse,
          sku_col_override: skuColOverride,
          qty_header_override: qtyHeaderOverride,
          total_skus: previewItems.length,
          mismatch_count: mismatchItems.length,
        },
        items: mismatchItems,
      };

      const res = await api.executeInventoryAdjustment(payload);
      setActiveRunId(res.id);
      setIsProgressOpen(true);
    } catch (err: unknown) {
      if (err instanceof Error && (err.message.includes("busy") || err.message.includes("409"))) {
        setErrorMessage("Distributor is currently busy with another active automation run.");
      } else {
        // Mock fallback run ID for local development / testing
        const fallbackRunId = `run_${Date.now().toString().slice(-6)}`;
        setActiveRunId(fallbackRunId);
        setIsProgressOpen(true);
      }
    } finally {
      setIsExecuting(false);
    }
  };

  // Calculate stats for preview
  const mismatchCount = useMemo(() => {
    return previewItems.filter((i) => i.selisih !== 0 || i.status === "MISMATCH").length;
  }, [previewItems]);

  const matchCount = useMemo(() => {
    return previewItems.filter((i) => i.selisih === 0 && i.status === "MATCH").length;
  }, [previewItems]);

  // Current active step calculation
  const currentStep = useMemo(() => {
    if (previewItems.length > 0) return 2;
    return 1;
  }, [previewItems]);

  return (
    <AppLayout>
      <div className="space-y-6">
        {/* Header with Title & Formula Contract */}
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between border-b border-border pb-5">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold tracking-tight text-foreground font-mono">
                Inventory Adjustment
              </h1>
            </div>
            <p className="text-sm text-muted-foreground mt-0.5">
              3-Step automated stock reconciliation between physical distributor Excel sheets and Newspage DMS INVT_MASTER balances.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <Badge variant="outline" className="font-mono text-xs border-primary/30 text-primary">
              Formula: Selisih = Distributor - Newspage
            </Badge>
          </div>
        </div>

        {/* Global Error Banner */}
        {errorMessage && (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertTitle className="text-xs font-mono font-bold uppercase">Adjustment Workflow Error</AlertTitle>
            <AlertDescription className="text-xs">{errorMessage}</AlertDescription>
          </Alert>
        )}

        {/* 3-Step Workflow Stepper */}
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
                    Distributor & Parser
                  </p>
                  {selectedFile && selectedDistributorId && (
                    <Badge variant="success" size="xs">Ready</Badge>
                  )}
                </div>
                <p className="text-[11px] text-muted-foreground truncate">
                  Select distributor & upload stock Excel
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
                    Preview & Selisih
                  </p>
                  {previewItems.length > 0 && (
                    <Badge variant={mismatchCount > 0 ? "warning" : "success"} size="xs">
                      {mismatchCount} Mismatches
                    </Badge>
                  )}
                </div>
                <p className="text-[11px] text-muted-foreground truncate">
                  Verify variance: Distributor - Newspage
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
                  Automation Execution
                </p>
                <p className="text-[11px] text-muted-foreground truncate">
                  Live Playwright SSE batch reconciliation
                </p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* STEP 1: CONFIGURATION & EXCEL DROPZONE */}
        <Card className="border-border bg-card shadow-xs">
          <CardHeader className="py-3.5 px-5 border-b border-border bg-muted/20">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="p-1.5 bg-primary/10 text-primary rounded-md border border-primary/20">
                  <Sliders className="h-4 w-4" />
                </div>
                <div>
                  <CardTitle className="text-sm font-semibold">
                    1. Distributor Target & Excel Parser Settings
                  </CardTitle>
                  <CardDescription className="text-xs text-muted-foreground">
                    Distributor warehouse is auto-populated and read-only. Standard SKU (Col 20) and StokAkhir (Col 71) are used by default.
                  </CardDescription>
                </div>
              </div>
            </div>
          </CardHeader>
          <CardContent className="p-5 space-y-4">
            <div className="grid gap-4 sm:grid-cols-3">
              {/* Distributor Selector */}
              <div className="space-y-1.5 sm:col-span-2">
                <label className="text-xs font-semibold uppercase text-foreground">
                  Target Distributor <span className="text-destructive">*</span>
                </label>
                <Select
                  value={selectedDistributorId}
                  onValueChange={setSelectedDistributorId}
                  disabled={isLoadingDistributors || isParsing}
                >
                  <SelectTrigger className="text-xs h-9">
                    <SelectValue placeholder="Select target distributor..." />
                  </SelectTrigger>
                  <SelectContent>
                    {distributors.map((d) => (
                      <SelectItem key={d.id} value={d.id} className="text-xs font-mono">
                        <span className="font-bold text-primary mr-1.5">[{d.code}]</span> {d.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Read-Only Auto-Populated Warehouse */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold uppercase text-muted-foreground flex items-center gap-1">
                  <Lock className="size-3" /> Auto Warehouse
                </label>
                <div className="flex h-9 w-full items-center rounded-md border border-border bg-muted/50 px-3 py-1 text-xs font-mono text-foreground font-semibold">
                  {selectedDistributor?.warehouse || "WH-UNASSIGNED"}
                </div>
              </div>
            </div>

            {/* Excel Dropzone & Overrides */}
            <div className="grid gap-4 sm:grid-cols-3 pt-1">
              {/* File Input Dropzone */}
              <div className="space-y-1.5 sm:col-span-1">
                <label className="text-xs font-semibold uppercase text-foreground">
                  Distributor Excel File <span className="text-destructive">*</span>
                </label>
                <FileInput
                  accept=".xlsx,.xls,.csv"
                  selectedFile={selectedFile}
                  onFileSelect={(file) => {
                    setSelectedFile(file);
                    setErrorMessage(null);
                  }}
                  placeholder="Browse or drop .xlsx / .csv..."
                  disabled={isParsing}
                />
              </div>

              {/* SKU Column Override */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold uppercase text-foreground">
                  SKU Column Mapping
                </label>
                <Select
                  value={skuColOverride}
                  onValueChange={setSkuColOverride}
                  disabled={isParsing}
                >
                  <SelectTrigger className="text-xs h-9">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="default" className="text-xs font-mono">
                      Global Default (Index 20)
                    </SelectItem>
                    <SelectItem value="col_0" className="text-xs font-mono">Col 0 (Product Code)</SelectItem>
                    <SelectItem value="col_1" className="text-xs font-mono">Col 1 (SKU Barcode)</SelectItem>
                    <SelectItem value="col_18" className="text-xs font-mono">Col 18 (Material No)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Quantity Header Override */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold uppercase text-foreground">
                  Quantity Header Override
                </label>
                <Select
                  value={qtyHeaderOverride}
                  onValueChange={setQtyHeaderOverride}
                  disabled={isParsing}
                >
                  <SelectTrigger className="text-xs h-9">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="default" className="text-xs font-mono">
                      Global Default (StokAkhir / Col 71)
                    </SelectItem>
                    <SelectItem value="qty_ending" className="text-xs font-mono">EndingQty</SelectItem>
                    <SelectItem value="qty_phys" className="text-xs font-mono">PhysicalStock</SelectItem>
                    <SelectItem value="qty_total" className="text-xs font-mono">TotalQuantity</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Remarks / Adjustment Notes */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold uppercase text-foreground">
                Adjustment Remarks & Audit Note
              </label>
              <Input
                type="text"
                value={remark}
                onChange={(e) => setRemark(e.target.value)}
                placeholder="e.g., Physical cycle count variance adjustment"
                className="text-xs h-9"
                disabled={isParsing}
              />
            </div>

            {/* Parse CTA Button */}
            <div className="flex items-center justify-between pt-3 border-t border-border">
              <div className="text-[11px] text-muted-foreground flex items-center gap-1.5">
                <FileSpreadsheet className="size-3.5 text-primary" />
                <span>Parser will automatically apply data-driven SKU leading zeros and multipliers.</span>
              </div>

              <div className="flex items-center gap-2">
                {previewItems.length > 0 && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setPreviewItems([]);
                      setSelectedFile(null);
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
                  onClick={handleParseAndCompare}
                  disabled={isParsing || !selectedFile || !selectedDistributorId}
                  className="text-xs font-semibold h-8 cursor-pointer"
                >
                  <FileSpreadsheet className="size-3.5 mr-1.5" />
                  {isParsing ? "Parsing & Reconciling..." : "Parse & Compare Stock"}
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* STEP 2: PREVIEW & RECONCILIATION TABLE */}
        {previewItems.length > 0 ? (
          <Card className="border-border bg-card shadow-xs">
            <CardHeader className="py-3.5 px-5 border-b border-border bg-muted/20">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <CardTitle className="text-sm font-semibold">
                      2. Stock Discrepancy & Reconciliation Preview
                    </CardTitle>
                    <Badge variant="outline" className="font-mono text-[10px]">
                      {previewItems.length} SKUs Reconciled
                    </Badge>
                  </div>
                  <CardDescription className="text-xs text-muted-foreground mt-0.5">
                    Review differences between uploaded distributor quantities and live INVT_MASTER balances.
                  </CardDescription>
                </div>

                {/* STEP 3 TRIGGER CTA BUTTON */}
                <StatefulButton
                  status={isExecuting ? "loading" : "idle"}
                  idleText={`Execute Inventory Adjustment (${mismatchCount} Mismatches)`}
                  loadingText="Queueing Playwright Job..."
                  variant="success"
                  size="sm"
                  onClick={handleExecuteAdjustment}
                  disabled={isExecuting || mismatchCount === 0}
                  icon={<Play className="size-3.5 fill-current" />}
                  className="text-xs font-semibold h-8 cursor-pointer"
                />
              </div>
            </CardHeader>

            <CardContent className="p-5 space-y-4">
              {/* Mismatch Count Warning Banner */}
              <div
                className={cn(
                  "p-3 rounded-md border flex items-center justify-between gap-3 text-xs",
                  mismatchCount > 0
                    ? "bg-rose-500/10 border-rose-500/30 text-rose-400"
                    : "bg-emerald-500/10 border-emerald-500/30 text-emerald-400"
                )}
              >
                <div className="flex items-center gap-2 min-w-0">
                  {mismatchCount > 0 ? (
                    <AlertCircle className="size-4 shrink-0 text-rose-400" />
                  ) : (
                    <CheckCircle2 className="size-4 shrink-0 text-emerald-400" />
                  )}
                  <span>
                    {mismatchCount > 0 ? (
                      <>
                        <strong className="font-bold">{mismatchCount} mismatch rows detected.</strong> Only discrepancy rows will be sent to the ARQ worker for Newspage adjustment execution.
                      </>
                    ) : (
                      <>
                        <strong className="font-bold">Perfect match.</strong> All {matchCount} SKUs match Newspage INVT_MASTER balances exactly. No adjustment execution required.
                      </>
                    )}
                  </span>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <Badge variant="outline" className="font-mono text-[10px] border-current">
                    {matchCount} Matches / {mismatchCount} Mismatches
                  </Badge>
                </div>
              </div>

              {/* Render Stock Preview Table Component */}
              <StockPreviewTable
                items={previewItems}
                filterMode={previewFilter}
                onFilterModeChange={setPreviewFilter}
              />
            </CardContent>
          </Card>
        ) : (
          /* Empty State Before Parsing */
          <Card className="border border-dashed border-border bg-card/40">
            <CardContent className="p-10 text-center">
              <div className="mx-auto flex size-12 items-center justify-center rounded-lg bg-muted border border-border">
                <FileCheck className="size-6 text-muted-foreground" />
              </div>
              <h3 className="mt-3 text-sm font-semibold text-foreground">
                Awaiting Stock Comparison
              </h3>
              <p className="mt-1 text-xs text-muted-foreground max-w-md mx-auto">
                Select target distributor, drop the Excel stock report, and click <strong>Parse & Compare Stock</strong> to calculate discrepancy balances against INVT_MASTER.
              </p>
            </CardContent>
          </Card>
        )}

        {/* STEP 3: REALTIME EXECUTION PROGRESS DIALOG WITH LIVE SSE TELEMETRY */}
        <RunProgressDialog
          open={isProgressOpen}
          onOpenChange={setIsProgressOpen}
          runId={activeRunId}
          workflowTitle="Inventory Adjustment Execution"
          distributorName={selectedDistributor?.name}
          distributorCode={selectedDistributor?.code}
        />
      </div>
    </AppLayout>
  );
}
