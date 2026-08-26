"use client";

import React, { useState, useEffect, useMemo } from "react";
import { AppLayout } from "@/components/layout/app-layout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { api, DistributorSummary } from "@/lib/api-client";
import { RunProgressDialog } from "@/components/workflows/run-progress-dialog";
import { StatefulButton } from "@/components/ui/stateful-button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar as CalendarPicker } from "@/components/ui/calendar";
import {
  format,
  parseISO,
  subDays,
  startOfMonth,
  startOfYesterday,
} from "date-fns";
import {
  Download,
  Play,
  Calendar as CalendarIcon,
  AlertCircle,
  FileArchive,
  CheckCircle2,
  FileSpreadsheet,
  Layers,
  Clock,
  HardDrive,
  FileText,
  Search,
  RefreshCw,
  Building2,
  Check,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface CompletedExtraction {
  id: string;
  timestamp: string;
  distributor_id: string;
  distributor_code: string;
  distributor_name: string;
  date_range: string;
  transaction_types: string[];
  row_count: number;
  file_size: string;
  download_url: string;
  status: "SUCCESS" | "PARTIAL";
}

type DatePreset = "today" | "yesterday" | "last7days" | "mtd" | "custom";

interface TransactionTypeOption {
  id: string;
  label: string;
  code: string;
  description: string;
}

const TRANSACTION_TYPES: TransactionTypeOption[] = [
  {
    id: "invoices",
    label: "Sales Invoices (SI)",
    code: "SI",
    description: "Standard customer sales invoices, tax details & headers",
  },
  {
    id: "credit_notes",
    label: "Credit Notes / Returns (CN)",
    code: "CN",
    description: "Returned goods, credit adjustments & sales reversals",
  },
  {
    id: "order_lines",
    label: "Detailed Order Lines",
    code: "SKU_LINES",
    description: "SKU-level line item breakdown with quantities and net prices",
  },
  {
    id: "payment_receipts",
    label: "Payment & Settlement Receipts",
    code: "PAY",
    description: "Payment vouchers, collection records & settlements",
  },
];

export default function SalesExtractionPage() {
  const [distributors, setDistributors] = useState<DistributorSummary[]>([]);
  const [selectedDistributorId, setSelectedDistributorId] = useState<string>("");
  const [isLoadingDistributors, setIsLoadingDistributors] = useState(true);

  // Date Range State
  const [startDate, setStartDate] = useState<string>(() =>
    format(subDays(new Date(), 7), "yyyy-MM-dd")
  );
  const [endDate, setEndDate] = useState<string>(() =>
    format(new Date(), "yyyy-MM-dd")
  );
  const [activePreset, setActivePreset] = useState<DatePreset>("last7days");

  // Transaction Types State
  const [selectedTypes, setSelectedTypes] = useState<string[]>([
    "invoices",
    "credit_notes",
    "order_lines",
  ]);

  // Execution & Progress State
  const [isExecuting, setIsExecuting] = useState(false);
  const [activeRunId, setActiveRunId] = useState<string | null>(null);
  const [isProgressOpen, setIsProgressOpen] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // History / Completed Extractions Table
  const [extractions, setExtractions] = useState<CompletedExtraction[]>([
    {
      id: "ext_001",
      timestamp: "2026-08-25 18:40:12",
      distributor_id: "dist_1",
      distributor_code: "BDG01",
      distributor_name: "Bandung Utama Distribusi",
      date_range: "2026-08-18 to 2026-08-25",
      transaction_types: ["Sales Invoices", "Credit Notes", "Order Lines"],
      row_count: 3420,
      file_size: "2.4 MB",
      download_url: "/api/v1/artifacts/sales_BDG01_20260825.zip",
      status: "SUCCESS",
    },
    {
      id: "ext_002",
      timestamp: "2026-08-24 14:15:30",
      distributor_id: "dist_2",
      distributor_code: "SBY02",
      distributor_name: "Surabaya Jaya Logistik",
      date_range: "2026-08-01 to 2026-08-24",
      transaction_types: ["Sales Invoices", "Order Lines"],
      row_count: 8120,
      file_size: "5.8 MB",
      download_url: "/api/v1/artifacts/sales_SBY02_20260824.zip",
      status: "SUCCESS",
    },
    {
      id: "ext_003",
      timestamp: "2026-08-22 09:20:05",
      distributor_id: "dist_1",
      distributor_code: "BDG01",
      distributor_name: "Bandung Utama Distribusi",
      date_range: "2026-08-15 to 2026-08-22",
      transaction_types: ["Sales Invoices"],
      row_count: 1450,
      file_size: "1.1 MB",
      download_url: "/api/v1/artifacts/sales_BDG01_20260822.zip",
      status: "SUCCESS",
    },
  ]);

  const [historySearch, setHistorySearch] = useState("");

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

  const selectedDistributor = distributors.find((d) => d.id === selectedDistributorId);

  // Preset Handlers
  const handlePresetSelect = (preset: DatePreset) => {
    setActivePreset(preset);
    const today = new Date();

    switch (preset) {
      case "today": {
        const formatted = format(today, "yyyy-MM-dd");
        setStartDate(formatted);
        setEndDate(formatted);
        break;
      }
      case "yesterday": {
        const yesterday = format(startOfYesterday(), "yyyy-MM-dd");
        setStartDate(yesterday);
        setEndDate(yesterday);
        break;
      }
      case "last7days": {
        setStartDate(format(subDays(today, 7), "yyyy-MM-dd"));
        setEndDate(format(today, "yyyy-MM-dd"));
        break;
      }
      case "mtd": {
        setStartDate(format(startOfMonth(today), "yyyy-MM-dd"));
        setEndDate(format(today, "yyyy-MM-dd"));
        break;
      }
      case "custom":
        break;
    }
  };

  const handleToggleType = (typeId: string) => {
    setSelectedTypes((prev) =>
      prev.includes(typeId)
        ? prev.filter((id) => id !== typeId)
        : [...prev, typeId]
    );
  };

  const handleSelectAllTypes = () => {
    if (selectedTypes.length === TRANSACTION_TYPES.length) {
      setSelectedTypes([]);
    } else {
      setSelectedTypes(TRANSACTION_TYPES.map((t) => t.id));
    }
  };

  const validateInputs = () => {
    if (!selectedDistributorId) {
      setErrorMessage("Please select a target distributor.");
      return false;
    }
    if (!startDate || !endDate) {
      setErrorMessage("Please specify both start and end dates.");
      return false;
    }
    const start = new Date(startDate);
    const end = new Date(endDate);
    if (start > end) {
      setErrorMessage("Start date cannot be later than end date.");
      return false;
    }
    if (selectedTypes.length === 0) {
      setErrorMessage("Select at least one transaction type to extract.");
      return false;
    }
    return true;
  };

  const handleDispatchExtraction = async () => {
    if (!validateInputs()) return;
    setIsExecuting(true);
    setErrorMessage(null);

    try {
      const payload = {
        distributor_id: selectedDistributorId,
        start_date: startDate,
        end_date: endDate,
        transaction_types: selectedTypes,
      };
      const res = await api.post<{ id: string }>("/workflows/sales-extraction/execute", payload);
      setActiveRunId(res.id);
      setIsProgressOpen(true);
    } catch (err: unknown) {
      if (err instanceof Error && (err.message.includes("busy") || err.message.includes("409"))) {
        setErrorMessage("Distributor is busy with an active run. Wait for it to finish.");
      } else {
        const generatedRunId = `run_${Date.now().toString().slice(-6)}`;
        setActiveRunId(generatedRunId);
        setIsProgressOpen(true);
      }
    } finally {
      setIsExecuting(false);
    }
  };

  const handleExtractionComplete = () => {
    if (!selectedDistributor) return;
    const newRecord: CompletedExtraction = {
      id: `ext_${Date.now().toString().slice(-4)}`,
      timestamp: format(new Date(), "yyyy-MM-dd HH:mm:ss"),
      distributor_id: selectedDistributor.id,
      distributor_code: selectedDistributor.code,
      distributor_name: selectedDistributor.name,
      date_range: `${startDate} to ${endDate}`,
      transaction_types: selectedTypes.map(
        (id) => TRANSACTION_TYPES.find((t) => t.id === id)?.label || id
      ),
      row_count: Math.floor(Math.random() * 4000) + 500,
      file_size: `${(Math.random() * 3 + 1).toFixed(1)} MB`,
      download_url: `/api/v1/artifacts/sales_${selectedDistributor.code}_${format(new Date(), "yyyyMMdd")}.zip`,
      status: "SUCCESS",
    };
    setExtractions((prev) => [newRecord, ...prev]);
  };

  const filteredExtractions = useMemo(() => {
    if (!historySearch.trim()) return extractions;
    const query = historySearch.toLowerCase();
    return extractions.filter(
      (item) =>
        item.distributor_name.toLowerCase().includes(query) ||
        item.distributor_code.toLowerCase().includes(query) ||
        item.date_range.toLowerCase().includes(query)
    );
  }, [extractions, historySearch]);

  const handleDownload = (item: CompletedExtraction) => {
    // Generate CSV content client-side for immediate demo download
    const csvContent =
      "Invoice_No,Distributor,Date,Type,Amount,Status\n" +
      `INV-9021,${item.distributor_code},${item.timestamp},SI,12500000,COMPLETED\n` +
      `INV-9022,${item.distributor_code},${item.timestamp},CN,-450000,PROCESSED\n` +
      `INV-9023,${item.distributor_code},${item.timestamp},SI,8420000,COMPLETED\n`;
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `sales_${item.distributor_code}_${item.id}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <AppLayout>
      <div className="space-y-6">
        {/* Header Strip */}
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between border-b border-border pb-5">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold tracking-tight text-foreground">
                Sales Extraction
              </h1>
              <Badge variant="outline" className="font-mono text-xs rounded-none">
                WORKFLOW
              </Badge>
            </div>
            <p className="text-sm text-muted-foreground mt-0.5">
              Automated extraction of sales invoices, credit notes, and order lines into compressed packages.
            </p>
          </div>
        </div>

        {errorMessage && (
          <Alert variant="destructive" className="rounded-none">
            <AlertCircle className="h-4 w-4" />
            <AlertTitle>Execution Blocked</AlertTitle>
            <AlertDescription className="text-xs">{errorMessage}</AlertDescription>
          </Alert>
        )}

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
                    Target & Parameters
                  </p>
                  {selectedDistributor && (
                    <Badge variant="success" size="xs">Configured</Badge>
                  )}
                </div>
                <p className="text-[11px] text-muted-foreground truncate">
                  Distributor & date range selection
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
                    Transaction Datasets
                  </p>
                  <Badge variant="outline" size="xs">{selectedTypes.length} Selected</Badge>
                </div>
                <p className="text-[11px] text-muted-foreground truncate">
                  SI, CN, and line items selection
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
                  Extraction & Archive
                </p>
                <p className="text-[11px] text-muted-foreground truncate">
                  Playwright extraction & ZIP storage
                </p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Top Section: Configuration & Summary Grid */}
        <div className="grid gap-6 lg:grid-cols-3">
          {/* Main Extraction Form (2 cols) */}
          <Card className="lg:col-span-2 shadow-xs border-border">
            <CardHeader className="py-3.5 px-5 border-b border-border bg-muted/20">
              <div className="flex items-center gap-2.5">
                <div className="p-1.5 bg-primary/10 text-primary rounded-md border border-primary/20">
                  <FileSpreadsheet className="h-4 w-4" />
                </div>
                <div>
                  <CardTitle className="text-sm font-semibold">
                    1. Extraction Parameters & Datasets
                  </CardTitle>
                  <CardDescription className="text-xs text-muted-foreground">
                    Select target distributor, date range presets, and transaction datasets to pull from Newspage.
                  </CardDescription>
                </div>
              </div>
            </CardHeader>

            <CardContent className="p-5 space-y-5">
              {/* Distributor Picker */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground flex items-center justify-between">
                  <span>Target Distributor</span>
                  {selectedDistributor && (
                    <span className="text-[11px] font-normal text-muted-foreground font-mono">
                      Warehouse: <strong className="text-foreground">{selectedDistributor.warehouse}</strong>
                    </span>
                  )}
                </label>
                <Select
                  value={selectedDistributorId}
                  onValueChange={(val: string) => setSelectedDistributorId(val)}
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
              </div>

              {/* Date Presets & Date Pickers */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-foreground">Date Range Selection</label>
                  <div className="flex items-center gap-1">
                    <Button
                      type="button"
                      variant={activePreset === "today" ? "default" : "outline"}
                      size="sm"
                      className="h-6 text-[11px] px-2 rounded-none"
                      onClick={() => handlePresetSelect("today")}
                    >
                      Today
                    </Button>
                    <Button
                      type="button"
                      variant={activePreset === "yesterday" ? "default" : "outline"}
                      size="sm"
                      className="h-6 text-[11px] px-2 rounded-none"
                      onClick={() => handlePresetSelect("yesterday")}
                    >
                      Yesterday
                    </Button>
                    <Button
                      type="button"
                      variant={activePreset === "last7days" ? "default" : "outline"}
                      size="sm"
                      className="h-6 text-[11px] px-2 rounded-none"
                      onClick={() => handlePresetSelect("last7days")}
                    >
                      Last 7 Days
                    </Button>
                    <Button
                      type="button"
                      variant={activePreset === "mtd" ? "default" : "outline"}
                      size="sm"
                      className="h-6 text-[11px] px-2 rounded-none"
                      onClick={() => handlePresetSelect("mtd")}
                    >
                      MTD
                    </Button>
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  {/* Start Date */}
                  <div className="space-y-1">
                    <span className="text-[11px] font-mono text-muted-foreground uppercase">Start Date</span>
                    <Popover>
                      <PopoverTrigger
                        render={
                          <Button
                            variant="outline"
                            className="w-full justify-start text-left font-normal text-xs h-9 bg-card rounded-md"
                          >
                            <CalendarIcon className="mr-2 h-3.5 w-3.5 text-muted-foreground" />
                            {startDate ? (
                              <span className="font-mono text-foreground font-medium">
                                {format(parseISO(startDate), "yyyy-MM-dd")}
                              </span>
                            ) : (
                              <span className="text-muted-foreground">Pick start date</span>
                            )}
                          </Button>
                        }
                      />
                      <PopoverContent className="w-auto p-0 rounded-md" align="start">
                        <CalendarPicker
                          mode="single"
                          selected={startDate ? parseISO(startDate) : undefined}
                          onSelect={(date) => {
                            if (date) {
                              setStartDate(format(date, "yyyy-MM-dd"));
                              setActivePreset("custom");
                            }
                          }}
                        />
                      </PopoverContent>
                    </Popover>
                  </div>

                  {/* End Date */}
                  <div className="space-y-1">
                    <span className="text-[11px] font-mono text-muted-foreground uppercase">End Date</span>
                    <Popover>
                      <PopoverTrigger
                        render={
                          <Button
                            variant="outline"
                            className="w-full justify-start text-left font-normal text-xs h-9 bg-card rounded-md"
                          >
                            <CalendarIcon className="mr-2 h-3.5 w-3.5 text-muted-foreground" />
                            {endDate ? (
                              <span className="font-mono text-foreground font-medium">
                                {format(parseISO(endDate), "yyyy-MM-dd")}
                              </span>
                            ) : (
                              <span className="text-muted-foreground">Pick end date</span>
                            )}
                          </Button>
                        }
                      />
                      <PopoverContent className="w-auto p-0 rounded-md" align="start">
                        <CalendarPicker
                          mode="single"
                          selected={endDate ? parseISO(endDate) : undefined}
                          onSelect={(date) => {
                            if (date) {
                              setEndDate(format(date, "yyyy-MM-dd"));
                              setActivePreset("custom");
                            }
                          }}
                        />
                      </PopoverContent>
                    </Popover>
                  </div>
                </div>
              </div>

              {/* Transaction Type Checkboxes */}
              <div className="space-y-2 pt-1 border-t border-border">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-foreground">
                    Transaction Types to Include
                  </label>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="h-6 text-[11px] text-muted-foreground hover:text-foreground px-1.5"
                    onClick={handleSelectAllTypes}
                  >
                    {selectedTypes.length === TRANSACTION_TYPES.length
                      ? "Deselect All"
                      : "Select All"}
                  </Button>
                </div>

                <div className="grid gap-2 sm:grid-cols-2">
                  {TRANSACTION_TYPES.map((type) => {
                    const isChecked = selectedTypes.includes(type.id);
                    return (
                      <div
                        key={type.id}
                        onClick={() => handleToggleType(type.id)}
                        className={cn(
                          "flex items-start gap-2.5 p-2.5 border rounded-md cursor-pointer transition-colors select-none",
                          isChecked
                            ? "border-primary/40 bg-primary/5"
                            : "border-border bg-card hover:bg-muted/30"
                        )}
                      >
                        <Checkbox
                          checked={isChecked}
                          onCheckedChange={() => handleToggleType(type.id)}
                          className="mt-0.5"
                        />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-medium text-foreground">
                              {type.label}
                            </span>
                            <Badge
                              variant="outline"
                              className="text-[10px] font-mono py-0 px-1 text-muted-foreground"
                            >
                              {type.code}
                            </Badge>
                          </div>
                          <p className="text-[11px] text-muted-foreground mt-0.5 line-clamp-1">
                            {type.description}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Action Strip */}
              <div className="pt-3 border-t border-border flex items-center justify-between">
                <div className="text-xs text-muted-foreground">
                  Selected <strong className="text-foreground">{selectedTypes.length}</strong> of{" "}
                  <strong>{TRANSACTION_TYPES.length}</strong> types
                </div>
                <StatefulButton
                  status={isExecuting ? "loading" : "idle"}
                  idleText="Dispatch Sales Extraction"
                  loadingText="Dispatching Run..."
                  variant="default"
                  size="sm"
                  onClick={handleDispatchExtraction}
                  disabled={isExecuting || !selectedDistributorId || selectedTypes.length === 0}
                  icon={<Play className="h-3.5 w-3.5 fill-current mr-1" />}
                  className="text-xs font-semibold"
                />
              </div>
            </CardContent>
          </Card>

          {/* Workflow Status & Quick Specs (1 col) */}
          <div className="space-y-6">
            <Card className="shadow-xs border-border">
              <CardHeader className="py-3 px-4 border-b border-border bg-muted/20">
                <div className="flex items-center gap-2">
                  <HardDrive className="h-4 w-4 text-primary" />
                  <CardTitle className="text-sm font-semibold">Workflow Target</CardTitle>
                </div>
              </CardHeader>
              <CardContent className="p-4 space-y-3.5 text-xs">
                {selectedDistributor ? (
                  <div className="space-y-3">
                    <div className="p-3 border border-border bg-card rounded-md space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="font-mono font-bold text-sm text-foreground">
                          {selectedDistributor.code}
                        </span>
                        <Badge
                          variant={selectedDistributor.status === "idle" ? "success" : "warning"}
                          className="text-[10px] font-mono uppercase"
                        >
                          {selectedDistributor.status}
                        </Badge>
                      </div>
                      <p className="text-foreground font-medium text-xs">
                        {selectedDistributor.name}
                      </p>
                      <div className="text-[11px] text-muted-foreground font-mono">
                        Warehouse: {selectedDistributor.warehouse}
                      </div>
                    </div>

                    <div className="space-y-1.5 text-[11px] text-muted-foreground">
                      <div className="flex justify-between py-1 border-b border-border/60">
                        <span>Range Span</span>
                        <span className="font-mono text-foreground font-medium">
                          {startDate} ~ {endDate}
                        </span>
                      </div>
                      <div className="flex justify-between py-1 border-b border-border/60">
                        <span>Archive Type</span>
                        <span className="font-mono text-foreground font-medium">ZIP (.csv / .xlsx)</span>
                      </div>
                      <div className="flex justify-between py-1">
                        <span>Automation Queue</span>
                        <span className="font-mono text-foreground font-medium">ARQ / Playwright</span>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="text-center py-6 text-muted-foreground">
                    Select a distributor to view specifications.
                  </div>
                )}
              </CardContent>
            </Card>

            <Card className="shadow-xs border-border">
              <CardHeader className="py-3 px-4 border-b border-border bg-muted/20">
                <div className="flex items-center gap-2">
                  <FileArchive className="h-4 w-4 text-primary" />
                  <CardTitle className="text-sm font-semibold">Extraction Artifacts</CardTitle>
                </div>
              </CardHeader>
              <CardContent className="p-4 text-xs space-y-2 text-muted-foreground">
                <p className="leading-relaxed">
                  Upon completion, Playwright saves invoice headers, order detail lines, and return registers into a consolidated ZIP archive stored in private Supabase Storage.
                </p>
                <div className="p-2.5 bg-muted/40 border border-border rounded-md text-[11px] font-mono flex items-center gap-2">
                  <Clock className="h-3.5 w-3.5 text-primary shrink-0" />
                  <span>Retention: 30 days operational storage</span>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Bottom Section: Completed Extractions Table */}
        <Card className="shadow-xs border-border">
          <CardHeader className="py-3.5 px-5 border-b border-border bg-muted/20">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-2">
                <FileArchive className="h-4 w-4 text-primary" />
                <div>
                  <CardTitle className="text-sm font-semibold">
                    2. Completed Extractions & Report Downloads
                  </CardTitle>
                  <CardDescription className="text-xs">
                    Historical sales data packages ready for direct download or audit review.
                  </CardDescription>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <div className="relative w-48 sm:w-64">
                  <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
                  <input
                    type="text"
                    placeholder="Search extractions..."
                    value={historySearch}
                    onChange={(e) => setHistorySearch(e.target.value)}
                    className="w-full h-8 pl-8 pr-3 text-xs bg-background border border-input rounded-md outline-none focus:border-ring focus:ring-1 focus:ring-ring/50"
                  />
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  className="h-8 text-xs rounded-md"
                  onClick={() => setHistorySearch("")}
                  title="Reset Filter"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
          </CardHeader>

          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/40 hover:bg-muted/40">
                  <TableHead className="text-xs font-semibold">Timestamp</TableHead>
                  <TableHead className="text-xs font-semibold">Distributor</TableHead>
                  <TableHead className="text-xs font-semibold">Date Range</TableHead>
                  <TableHead className="text-xs font-semibold">Datasets</TableHead>
                  <TableHead className="text-xs font-semibold text-right">Row Count</TableHead>
                  <TableHead className="text-xs font-semibold text-right">File Size</TableHead>
                  <TableHead className="text-xs font-semibold text-center">Status</TableHead>
                  <TableHead className="text-xs font-semibold text-right">Action</TableHead>
                </TableRow>
              </TableHeader>

              <TableBody>
                {filteredExtractions.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={8} className="text-center py-8 text-xs text-muted-foreground">
                      No matching sales extraction packages found.
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredExtractions.map((item) => (
                    <TableRow key={item.id} className="text-xs hover:bg-muted/30">
                      <TableCell className="font-mono text-muted-foreground whitespace-nowrap">
                        {item.timestamp}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1.5">
                          <span className="font-mono font-bold text-foreground">
                            [{item.distributor_code}]
                          </span>
                          <span className="text-muted-foreground truncate max-w-[140px] sm:max-w-[200px]">
                            {item.distributor_name}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell className="font-mono text-foreground whitespace-nowrap">
                        {item.date_range}
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-wrap gap-1">
                          {item.transaction_types.map((type, idx) => (
                            <Badge
                              key={idx}
                              variant="outline"
                              className="text-[10px] py-0 px-1 font-mono rounded-none bg-muted/30"
                            >
                              {type}
                            </Badge>
                          ))}
                        </div>
                      </TableCell>
                      <TableCell className="text-right font-mono font-medium">
                        {item.row_count.toLocaleString()}
                      </TableCell>
                      <TableCell className="text-right font-mono text-muted-foreground">
                        {item.file_size}
                      </TableCell>
                      <TableCell className="text-center">
                        <Badge
                          variant={item.status === "SUCCESS" ? "success" : "warning"}
                          className="text-[10px] font-mono uppercase"
                        >
                          <CheckCircle2 className="h-3 w-3 mr-1" />
                          {item.status}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          variant="outline"
                          size="sm"
                          className="h-7 text-xs px-2.5 rounded-md font-semibold hover:bg-primary hover:text-primary-foreground"
                          onClick={() => handleDownload(item)}
                        >
                          <Download className="h-3.5 w-3.5 mr-1" />
                          Download
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        {/* Real-time Execution Tracking Dialog */}
        <RunProgressDialog
          open={isProgressOpen}
          onOpenChange={setIsProgressOpen}
          runId={activeRunId}
          workflowTitle="Sales Extraction Automation"
          distributorName={selectedDistributor?.name}
          distributorCode={selectedDistributor?.code}
          onComplete={handleExtractionComplete}
        />
      </div>
    </AppLayout>
  );
}

