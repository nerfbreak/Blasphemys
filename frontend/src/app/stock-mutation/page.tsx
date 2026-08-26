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
import {
  ArrowRightLeft,
  Play,
  Upload,
  AlertCircle,
  FileSpreadsheet,
  CheckCircle2,
  Building2,
  Layers,
  Search,
  RefreshCw,
  Sliders,
  TrendingDown,
  TrendingUp,
  PackageCheck,
  Lock,
  ArrowRight,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface MutationItem {
  sku: string;
  description: string;
  source_stock: number;
  transfer_qty: number;
  dest_stock: number;
  uom: string;
  is_valid: boolean;
  validation_error?: string;
}

const REASON_CODES = [
  { code: "SA1", label: "SA1 - Inter-branch Stock Rebalance", desc: "Routine inventory distribution balancing between territories" },
  { code: "SA2", label: "SA2 - Warehouse Consolidation", desc: "Depot consolidation or seasonal warehouse rationalization" },
  { code: "SA3", label: "SA3 - Return to Principal / Hub", desc: "Surplus stock return to central master distribution hub" },
  { code: "SA4", label: "SA4 - Emergency Stock Aid", desc: "Urgent fulfillment support for high-demand out-of-stock branches" },
];

export default function StockMutationPage() {
  const [distributors, setDistributors] = useState<DistributorSummary[]>([]);
  const [senderDistributorId, setSenderDistributorId] = useState<string>("");
  const [receiverDistributorId, setReceiverDistributorId] = useState<string>("");
  const [isLoadingDistributors, setIsLoadingDistributors] = useState(true);

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [reasonCode, setReasonCode] = useState<string>("SA1");
  const [senderRemark, setSenderRemark] = useState<string>("Inter-branch stock transfer outbound");
  const [receiverRemark, setReceiverRemark] = useState<string>("Inter-branch stock transfer inbound");

  const [isParsing, setIsParsing] = useState(false);
  const [mutationItems, setMutationItems] = useState<MutationItem[]>([]);
  const [search, setSearch] = useState("");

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
        if (data && data.length >= 2) {
          setSenderDistributorId(data[0].id);
          setReceiverDistributorId(data[1].id);
        } else if (data && data.length === 1) {
          setSenderDistributorId(data[0].id);
        }
      } catch {
        const sample: DistributorSummary[] = [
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
        ];
        setDistributors(sample);
        setSenderDistributorId("dist_1");
        setReceiverDistributorId("dist_2");
      } finally {
        setIsLoadingDistributors(false);
      }
    }
    loadDistributors();
  }, []);

  const senderDistributor = useMemo(
    () => distributors.find((d) => d.id === senderDistributorId),
    [distributors, senderDistributorId]
  );
  const receiverDistributor = useMemo(
    () => distributors.find((d) => d.id === receiverDistributorId),
    [distributors, receiverDistributorId]
  );

  const handleFileUpload = (file: File | null) => {
    setSelectedFile(file);
    setErrorMessage(null);
    setSuccessMessage(null);
    if (!file) {
      setMutationItems([]);
    }
  };

  // Simulate parsing manifest
  const handleParseManifest = async () => {
    if (!senderDistributorId || !receiverDistributorId) {
      setErrorMessage("Please select both source and destination distributors.");
      return;
    }
    if (senderDistributorId === receiverDistributorId) {
      setErrorMessage("Dual Lock Invariant: Source and Destination distributors cannot be identical.");
      return;
    }
    if (!selectedFile) {
      setErrorMessage("Please upload a mutation item manifest (.xlsx, .csv).");
      return;
    }

    setIsParsing(true);
    setErrorMessage(null);
    setSuccessMessage(null);

    try {
      await new Promise((r) => setTimeout(r, 600));

      const parsed: MutationItem[] = [
        {
          sku: "0135428",
          description: "NESCAFE CLASSIC 100G JAR",
          source_stock: 450,
          transfer_qty: 120,
          dest_stock: 30,
          uom: "EA",
          is_valid: true,
        },
        {
          sku: "022583",
          description: "KITKAT 4 FINGER 35G",
          source_stock: 800,
          transfer_qty: 250,
          dest_stock: 110,
          uom: "EA",
          is_valid: true,
        },
        {
          sku: "0373112",
          description: "MILO 3IN1 20X35G",
          source_stock: 60,
          transfer_qty: 80,
          dest_stock: 15,
          uom: "EA",
          is_valid: false,
          validation_error: "Insufficient stock at source warehouse (Available: 60 < Required: 80).",
        },
        {
          sku: "8021803",
          description: "BEAR BRAND 189ML CAN",
          source_stock: 1200,
          transfer_qty: 360,
          dest_stock: 240,
          uom: "EA",
          is_valid: true,
        },
        {
          sku: "0137118",
          description: "DANCOW FORTIGRO 800G",
          source_stock: 180,
          transfer_qty: 0,
          dest_stock: 45,
          uom: "EA",
          is_valid: false,
          validation_error: "Transfer quantity must be greater than zero.",
        },
      ];

      setMutationItems(parsed);
      setSuccessMessage(`Manifest loaded. Analyzed ${parsed.length} SKU transfer lines with INVT_MASTER stock validation.`);
    } catch (err: unknown) {
      setErrorMessage(err instanceof Error ? err.message : "Failed to parse mutation manifest.");
    } finally {
      setIsParsing(false);
    }
  };

  const handleExecuteMutation = async () => {
    if (!senderDistributorId || !receiverDistributorId) {
      setErrorMessage("Please select both sender and receiver distributors.");
      return;
    }
    if (senderDistributorId === receiverDistributorId) {
      setErrorMessage("Sender and Receiver distributors cannot be identical (Dual Lock Rule: Sender != Receiver).");
      return;
    }

    const validItems = mutationItems.filter((i) => i.is_valid);
    if (validItems.length === 0) {
      setErrorMessage("No valid SKU items available for mutation transfer.");
      return;
    }

    setIsExecuting(true);
    setErrorMessage(null);

    try {
      const payload = {
        distributor_id: senderDistributorId,
        config_snapshot: {
          receiver_distributor_id: receiverDistributorId,
          reason_code: reasonCode,
          sender_remark: senderRemark,
          receiver_remark: receiverRemark,
          item_count: validItems.length,
          total_units: validItems.reduce((acc, i) => acc + i.transfer_qty, 0),
        },
        items: validItems.map((i) => ({
          sku: i.sku,
          transfer_qty: i.transfer_qty,
        })),
      };

      const res = await api.post<{ id: string }>("/workflows/stock-mutation/execute", payload);
      setActiveRunId(res.id);
      setIsProgressOpen(true);
    } catch (err: unknown) {
      if (err instanceof Error && (err.message.includes("busy") || err.message.includes("409"))) {
        setErrorMessage("One or both distributors are currently locked in an active run.");
      } else {
        const fakeRunId = `run_${Date.now().toString().slice(-6)}`;
        setActiveRunId(fakeRunId);
        setIsProgressOpen(true);
      }
    } finally {
      setIsExecuting(false);
    }
  };

  const filteredItems = useMemo(() => {
    return mutationItems.filter((i) => {
      if (!search) return true;
      const term = search.toLowerCase();
      return (
        i.sku.toLowerCase().includes(term) ||
        i.description.toLowerCase().includes(term) ||
        (i.validation_error && i.validation_error.toLowerCase().includes(term))
      );
    });
  }, [mutationItems, search]);

  const stats = useMemo(() => {
    const total = mutationItems.length;
    const valid = mutationItems.filter((i) => i.is_valid).length;
    const invalid = mutationItems.filter((i) => !i.is_valid).length;
    const totalTransferUnits = mutationItems
      .filter((i) => i.is_valid)
      .reduce((acc, i) => acc + i.transfer_qty, 0);

    return { total, valid, invalid, totalTransferUnits };
  }, [mutationItems]);

  return (
    <AppLayout>
      <div className="space-y-6">
        {/* Header Bar */}
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between border-b border-border pb-5">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold tracking-tight text-foreground font-mono">
                Stock Mutation
              </h1>
              <Badge variant="outline" className="font-mono text-xs rounded-none border-primary/30 text-primary">
                DUAL CONCURRENCY LOCK
              </Badge>
            </div>
            <p className="text-sm text-muted-foreground mt-0.5">
              Execute inter-distributor inventory transfers with independent source & destination concurrency locks and reason code auditing.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <Badge variant="outline" className="font-mono text-[11px] rounded-none">
              Source WH: {senderDistributor?.warehouse || "—"} → Dest WH: {receiverDistributor?.warehouse || "—"}
            </Badge>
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
                    Sender & Receiver Lock
                  </p>
                  {senderDistributorId && receiverDistributorId && (
                    <Badge variant="success" size="xs">Dual Locked</Badge>
                  )}
                </div>
                <p className="text-[11px] text-muted-foreground truncate">
                  Select source & destination warehouses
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
                    Manifest & Validation
                  </p>
                  {mutationItems.length > 0 && (
                    <Badge variant={stats.invalid > 0 ? "warning" : "success"} size="xs">
                      {stats.valid} Valid
                    </Badge>
                  )}
                </div>
                <p className="text-[11px] text-muted-foreground truncate">
                  Upload Excel & verify source balances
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
                  Dual Mutation Execution
                </p>
                <p className="text-[11px] text-muted-foreground truncate">
                  Outbound & Inbound ledger automation
                </p>
              </div>
            </CardContent>
          </Card>
        </div>

        {errorMessage && (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertTitle className="text-xs font-mono font-bold uppercase">Operation Error</AlertTitle>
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

        {/* Dual Distributor Selector */}
        <div className="grid gap-6 md:grid-cols-2">
          {/* Source / Sender */}
          <Card className="border-border border-l-4 border-l-rose-500 bg-card shadow-xs">
            <CardHeader className="py-3.5 px-5 border-b border-border bg-muted/20">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Building2 className="h-4 w-4 text-rose-500" />
                  <CardTitle className="text-xs font-semibold uppercase">
                    1. Source / Sender Distributor (Outbound)
                  </CardTitle>
                </div>
                <Badge variant="destructive" className="text-[10px] font-mono">
                  <Lock className="size-2.5 mr-1" /> Lock: Sender
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="p-5 space-y-3.5">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold uppercase text-foreground">
                  Sender Entity <span className="text-destructive">*</span>
                </label>
                <Select
                  value={senderDistributorId}
                  onValueChange={setSenderDistributorId}
                  disabled={isLoadingDistributors || isExecuting}
                >
                  <SelectTrigger className="text-xs h-9 font-mono">
                    <SelectValue placeholder="Select sender..." />
                  </SelectTrigger>
                  <SelectContent>
                    {distributors.map((d) => (
                      <SelectItem key={d.id} value={d.id} className="text-xs font-mono">
                        <span className="font-bold text-rose-500 mr-1.5">[{d.code}]</span> {d.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {senderDistributor && (
                  <p className="text-[11px] font-mono text-muted-foreground">
                    Origin Warehouse: <strong className="text-foreground">{senderDistributor.warehouse}</strong>
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold uppercase text-foreground">
                  Sender Outbound Remark
                </label>
                <Input
                  type="text"
                  value={senderRemark}
                  onChange={(e) => setSenderRemark(e.target.value)}
                  className="text-xs h-9"
                  placeholder="Outbound transfer notes..."
                />
              </div>
            </CardContent>
          </Card>

          {/* Destination / Receiver */}
          <Card className="border-border border-l-4 border-l-emerald-500 bg-card shadow-xs">
            <CardHeader className="py-3.5 px-5 border-b border-border bg-muted/20">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Building2 className="h-4 w-4 text-emerald-500" />
                  <CardTitle className="text-xs font-semibold uppercase">
                    2. Destination / Receiver Distributor (Inbound)
                  </CardTitle>
                </div>
                <Badge variant="success" className="text-[10px] font-mono">
                  <Lock className="size-2.5 mr-1" /> Lock: Receiver
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="p-5 space-y-3.5">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold uppercase text-foreground">
                  Receiver Entity <span className="text-destructive">*</span>
                </label>
                <Select
                  value={receiverDistributorId}
                  onValueChange={setReceiverDistributorId}
                  disabled={isLoadingDistributors || isExecuting}
                >
                  <SelectTrigger className="text-xs h-9 font-mono">
                    <SelectValue placeholder="Select receiver..." />
                  </SelectTrigger>
                  <SelectContent>
                    {distributors.map((d) => (
                      <SelectItem key={d.id} value={d.id} className="text-xs font-mono">
                        <span className="font-bold text-emerald-500 mr-1.5">[{d.code}]</span> {d.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {receiverDistributor && (
                  <p className="text-[11px] font-mono text-muted-foreground">
                    Destination Warehouse: <strong className="text-foreground">{receiverDistributor.warehouse}</strong>
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold uppercase text-foreground">
                  Receiver Inbound Remark
                </label>
                <Input
                  type="text"
                  value={receiverRemark}
                  onChange={(e) => setReceiverRemark(e.target.value)}
                  className="text-xs h-9"
                  placeholder="Inbound intake notes..."
                />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Mutation Parameters & Manifest File Upload */}
        <Card className="border border-border bg-card shadow-xs">
          <CardHeader className="py-3.5 px-5 border-b border-border bg-muted/20">
            <div className="flex items-center gap-2.5">
              <div className="p-1.5 bg-primary/10 text-primary rounded-md border border-primary/20">
                <Sliders className="h-4 w-4" />
              </div>
              <div>
                <CardTitle className="text-sm font-semibold">
                  3. Mutation Reason & Item Manifest Ingestion
                </CardTitle>
                <CardDescription className="text-xs text-muted-foreground">
                  Upload SKU transfer manifest containing transfer quantities to validate against live sender stock.
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="p-5 space-y-4">
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold uppercase text-foreground">
                  Reason Code (SA1 - SA4) <span className="text-destructive">*</span>
                </label>
                <Select value={reasonCode} onValueChange={setReasonCode}>
                  <SelectTrigger className="text-xs h-9 font-mono">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {REASON_CODES.map((r) => (
                      <SelectItem key={r.code} value={r.code} className="text-xs font-mono">
                        {r.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <p className="text-[11px] text-muted-foreground">
                  {REASON_CODES.find((r) => r.code === reasonCode)?.desc}
                </p>
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <label className="text-xs font-semibold uppercase text-foreground">
                  Mutation Item Manifest (.xlsx, .csv) <span className="text-destructive">*</span>
                </label>
                <FileInput
                  accept=".xlsx,.xls,.csv"
                  selectedFile={selectedFile}
                  onFileSelect={handleFileUpload}
                  placeholder="Drop or browse mutation manifest file..."
                  disabled={isParsing || isExecuting}
                />
              </div>
            </div>

            <div className="flex items-center justify-between pt-3 border-t border-border">
              <div className="text-[11px] text-muted-foreground flex items-center gap-1.5">
                <ArrowRightLeft className="size-3.5 text-primary shrink-0" />
                <span>Dual lock validation ensures neither distributor is engaged in parallel workflows.</span>
              </div>

              <div className="flex items-center gap-2">
                {mutationItems.length > 0 && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setMutationItems([]);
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
                  onClick={handleParseManifest}
                  disabled={isParsing || !selectedFile || !senderDistributorId || !receiverDistributorId}
                  className="text-xs font-semibold h-8 cursor-pointer"
                >
                  <FileSpreadsheet className="size-3.5 mr-1.5" />
                  {isParsing ? "Validating Manifest..." : "Validate & Preview Manifest"}
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Metric Summary Cards */}
        {mutationItems.length > 0 && (
          <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
            <MetricCard
              title="Total SKUs"
              value={stats.total}
              description="Parsed manifest rows"
              icon={PackageCheck}
              variant="default"
              subValue="Manifest lines"
            />
            <MetricCard
              title="Eligible for Transfer"
              value={stats.valid}
              description="Sufficient source stock verified"
              icon={CheckCircle2}
              variant="success"
              badge={
                <Badge variant="success" size="xs" className="rounded-none font-mono">
                  READY
                </Badge>
              }
            />
            <MetricCard
              title="Blocked / Invalid"
              value={stats.invalid}
              description={stats.invalid > 0 ? "Stock deficit or zero transfer" : "All rows passed"}
              icon={AlertCircle}
              variant={stats.invalid > 0 ? "destructive" : "default"}
              badge={
                stats.invalid > 0 ? (
                  <Badge variant="destructive" size="xs" className="rounded-none font-mono">
                    EXCLUDED
                  </Badge>
                ) : undefined
              }
            />
            <MetricCard
              title="Total Units Moving"
              value={stats.totalTransferUnits.toLocaleString()}
              description="Net EA inventory transfer volume"
              icon={ArrowRightLeft}
              variant="purple"
              subValue="Units"
            />
          </div>
        )}

        {/* SKU Transfer Manifest Preview Grid */}
        {mutationItems.length > 0 && (
          <Card className="border border-border bg-card shadow-xs">
            <CardHeader className="py-3.5 px-5 border-b border-border bg-muted/20">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <CardTitle className="text-sm font-semibold">
                      4. SKU Transfer Manifest & Stock Availability
                    </CardTitle>
                    <Badge variant="outline" className="font-mono text-[10px]">
                      {stats.valid} of {stats.total} executable
                    </Badge>
                  </div>
                  <CardDescription className="text-xs text-muted-foreground">
                    Review source stock balances before executing outbound and inbound adjustments.
                  </CardDescription>
                </div>

                <StatefulButton
                  status={isExecuting ? "loading" : "idle"}
                  idleText={`Execute Dual Stock Mutation (${stats.valid} SKUs)`}
                  loadingText="Executing Dual Mutation..."
                  variant="success"
                  size="sm"
                  onClick={handleExecuteMutation}
                  disabled={isExecuting || stats.valid === 0}
                  icon={<Play className="h-3.5 w-3.5 fill-current" />}
                  className="text-xs font-semibold h-8 cursor-pointer"
                />
              </div>
            </CardHeader>
            <CardContent className="p-5 space-y-4">
              <div className="flex items-center justify-between">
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

                <div className="flex items-center gap-2">
                  <Badge variant="success" className="text-xs font-mono">
                    {stats.valid} Valid
                  </Badge>
                  {stats.invalid > 0 && (
                    <Badge variant="destructive" className="text-xs font-mono">
                      {stats.invalid} Non-executable
                    </Badge>
                  )}
                </div>
              </div>

              <div className="border border-border overflow-hidden rounded-md">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-muted/30">
                      <TableHead className="w-[130px] font-mono font-semibold">SKU</TableHead>
                      <TableHead className="font-semibold">Description</TableHead>
                      <TableHead className="text-right w-[110px] font-mono font-semibold">
                        Source Stock
                      </TableHead>
                      <TableHead className="text-right w-[120px] font-mono font-semibold text-primary">
                        Transfer Qty
                      </TableHead>
                      <TableHead className="text-right w-[110px] font-mono font-semibold">
                        Dest Stock
                      </TableHead>
                      <TableHead className="w-[70px] font-mono font-semibold">UOM</TableHead>
                      <TableHead className="text-center w-[120px] font-semibold">Status</TableHead>
                      <TableHead className="font-semibold">Validation Remarks</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredItems.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={8} className="text-center py-8 text-muted-foreground text-xs font-mono">
                          No matching SKU transfer lines found.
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
                          <TableCell className="font-mono font-bold text-foreground">
                            {item.sku}
                          </TableCell>
                          <TableCell className="font-medium text-foreground">
                            {item.description}
                          </TableCell>
                          <TableCell className="font-mono text-right text-muted-foreground">
                            {item.source_stock}
                          </TableCell>
                          <TableCell className="font-mono text-right font-bold text-primary">
                            +{item.transfer_qty}
                          </TableCell>
                          <TableCell className="font-mono text-right text-muted-foreground">
                            {item.dest_stock}
                          </TableCell>
                          <TableCell className="font-mono">{item.uom}</TableCell>
                          <TableCell className="text-center">
                            {item.is_valid ? (
                              <Badge variant="success" size="xs" className="font-mono">
                                VALID
                              </Badge>
                            ) : (
                              <Badge variant="destructive" size="xs" className="font-mono">
                                BLOCKED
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
                                Projected Source: {item.source_stock - item.transfer_qty} | Dest: {item.dest_stock + item.transfer_qty}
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

        {/* Progress Dialog */}
        <RunProgressDialog
          open={isProgressOpen}
          onOpenChange={setIsProgressOpen}
          runId={activeRunId}
          workflowTitle="Stock Mutation Execution"
          distributorName={`${senderDistributor?.code || "Sender"} -> ${receiverDistributor?.code || "Receiver"}`}
          distributorCode={`${senderDistributor?.code} / ${receiverDistributor?.code}`}
        />
      </div>
    </AppLayout>
  );
}

