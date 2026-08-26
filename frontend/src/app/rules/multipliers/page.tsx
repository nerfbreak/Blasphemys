"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
import { AppLayout } from "@/components/layout/app-layout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { MetricCard } from "@/components/ui/metric-card";
import { DataTableToolbar } from "@/components/ui/data-table-toolbar";
import { DataTableFacetedFilter, type DataTableFacetedFilterOption } from "@/components/ui/data-table-faceted-filter";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import { CopyButton } from "@/components/ui/copy-button";
import { useAuth } from "@/lib/auth-context";
import { api, ApiError } from "@/lib/api-client";
import { formatDate, cn } from "@/lib/utils";
import {
  Percent,
  Plus,
  RefreshCw,
  AlertCircle,
  Trash2,
  Edit2,
  UploadCloud,
  FileSpreadsheet,
  CheckCircle2,
  Layers,
  Calculator,
  Store,
  FileUp,
  MoreHorizontal,
  Copy,
} from "lucide-react";

export interface DistributorSkuMultiplier {
  id: string;
  distributor_id: string;
  distributor_code?: string;
  distributor_name?: string;
  sku: string;
  multiplier: number;
  description?: string | null;
  created_at?: string;
  updated_at?: string;
}

interface CsvRowValidation {
  rowNumber: number;
  distributor_code: string;
  sku: string;
  multiplier: number;
  description?: string;
  isValid: boolean;
  error?: string;
}

const INITIAL_MULTIPLIERS: DistributorSkuMultiplier[] = [
  {
    id: "mul_1",
    distributor_id: "dist_1",
    distributor_code: "BDG01",
    distributor_name: "Bandung Utama Distribusi",
    sku: "8021803",
    multiplier: 12,
    description: "Carton to single-unit pack conversion factor",
    created_at: "2026-02-01T08:00:00Z",
    updated_at: "2026-08-20T10:15:00Z",
  },
  {
    id: "mul_2",
    distributor_id: "dist_1",
    distributor_code: "BDG01",
    distributor_name: "Bandung Utama Distribusi",
    sku: "8021804",
    multiplier: 24,
    description: "Bulk carton pack multiplier",
    created_at: "2026-02-01T08:00:00Z",
    updated_at: "2026-08-20T10:15:00Z",
  },
  {
    id: "mul_3",
    distributor_id: "dist_2",
    distributor_code: "JKT02",
    distributor_name: "Jakarta Megah Niaga",
    sku: "0135428",
    multiplier: 6,
    description: "Bundle multiplier factor",
    created_at: "2026-02-15T10:00:00Z",
    updated_at: "2026-08-22T14:30:00Z",
  },
  {
    id: "mul_4",
    distributor_id: "dist_3",
    distributor_code: "SBY01",
    distributor_name: "Surabaya Surya Mandiri",
    sku: "0137118",
    multiplier: 10,
    description: "Case to piece multiplier",
    created_at: "2026-02-20T11:00:00Z",
    updated_at: "2026-08-24T09:00:00Z",
  },
];

const KNOWN_DISTRIBUTORS = [
  { code: "ALL", name: "All Distributors (Global)" },
  { code: "BDG01", name: "Bandung Utama Distribusi" },
  { code: "JKT02", name: "Jakarta Megah Niaga" },
  { code: "SBY01", name: "Surabaya Surya Mandiri" },
  { code: "MDN01", name: "Medan Prima Niaga" },
];

export default function MultipliersManagementPage() {
  const { user } = useAuth();
  const isSuperuser = user?.role === "SUPERUSER";

  const [multipliers, setMultipliers] = useState<DistributorSkuMultiplier[]>(INITIAL_MULTIPLIERS);
  const [searchTerm, setSearchTerm] = useState("");
  const [distributorFilters, setDistributorFilters] = useState<Set<string>>(new Set());
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Single Item Create / Edit Dialog State
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<DistributorSkuMultiplier | null>(null);
  const [distributorCode, setDistributorCode] = useState("BDG01");
  const [sku, setSku] = useState("");
  const [multiplierVal, setMultiplierVal] = useState<number>(12);
  const [description, setDescription] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Bulk CSV Upload Dialog State
  const [isBulkOpen, setIsBulkOpen] = useState(false);
  const [csvContent, setCsvContent] = useState("");
  const [isUploading, setIsUploading] = useState(false);
  const [bulkError, setBulkError] = useState<string | null>(null);

  const loadMultipliers = useCallback(async () => {
    setIsLoading(true);
    setErrorMsg(null);
    try {
      const data = await api.get<DistributorSkuMultiplier[]>("/rules/multipliers");
      if (data && Array.isArray(data) && data.length > 0) {
        setMultipliers(data);
      }
    } catch {
      // Fallback to seed state
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadMultipliers();
  }, [loadMultipliers]);

  const distributorFilterOptions: DataTableFacetedFilterOption[] = useMemo(() => {
    const codes = Array.from(new Set(multipliers.map((m) => m.distributor_code || "ALL")));
    return codes.map((code) => {
      const dist = KNOWN_DISTRIBUTORS.find((d) => d.code === code);
      return {
        label: dist ? `${dist.code} - ${dist.name}` : code,
        value: code,
        icon: Store,
      };
    });
  }, [multipliers]);

  // Filtered dataset
  const filteredMultipliers = useMemo(() => {
    return multipliers.filter((m) => {
      const matchesSearch =
        m.sku.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (m.distributor_code && m.distributor_code.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (m.distributor_name && m.distributor_name.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (m.description && m.description.toLowerCase().includes(searchTerm.toLowerCase()));

      const distCode = m.distributor_code || "ALL";
      const matchesDistributor =
        distributorFilters.size === 0 || distributorFilters.has(distCode);

      return matchesSearch && matchesDistributor;
    });
  }, [multipliers, searchTerm, distributorFilters]);

  // Derived metrics
  const totalRules = multipliers.length;
  const distinctSkus = useMemo(() => new Set(multipliers.map((m) => m.sku)).size, [multipliers]);
  const distinctDistributors = useMemo(
    () => new Set(multipliers.map((m) => m.distributor_code || "ALL")).size,
    [multipliers]
  );

  // Parse and validate bulk CSV input
  const parsedCsvRows = useMemo<CsvRowValidation[]>(() => {
    if (!csvContent.trim()) return [];

    const lines = csvContent.split("\n").map((l) => l.trim()).filter((l) => l.length > 0);
    if (lines.length === 0) return [];

    const startIndex =
      lines[0].toLowerCase().includes("distributor") || lines[0].toLowerCase().includes("sku")
        ? 1
        : 0;

    const results: CsvRowValidation[] = [];

    for (let i = startIndex; i < lines.length; i++) {
      const line = lines[i];
      const parts = line.split(",").map((p) => p.trim());
      const rowNumber = i + 1;

      if (parts.length < 3) {
        results.push({
          rowNumber,
          distributor_code: parts[0] || "",
          sku: parts[1] || "",
          multiplier: 0,
          isValid: false,
          error: "Row must contain at least: distributor_code, sku, multiplier",
        });
        continue;
      }

      const code = parts[0].toUpperCase();
      const skuVal = parts[1];
      const multVal = parseFloat(parts[2]);
      const descVal = parts.slice(3).join(", ");

      if (!code) {
        results.push({
          rowNumber,
          distributor_code: code,
          sku: skuVal,
          multiplier: multVal || 0,
          isValid: false,
          error: "Missing distributor code",
        });
      } else if (!skuVal) {
        results.push({
          rowNumber,
          distributor_code: code,
          sku: skuVal,
          multiplier: multVal || 0,
          isValid: false,
          error: "Missing SKU",
        });
      } else if (isNaN(multVal) || multVal <= 0) {
        results.push({
          rowNumber,
          distributor_code: code,
          sku: skuVal,
          multiplier: multVal,
          isValid: false,
          error: "Multiplier must be positive number",
        });
      } else {
        results.push({
          rowNumber,
          distributor_code: code,
          sku: skuVal,
          multiplier: multVal,
          description: descVal || undefined,
          isValid: true,
        });
      }
    }

    return results;
  }, [csvContent]);

  const validCsvCount = useMemo(() => parsedCsvRows.filter((r) => r.isValid).length, [parsedCsvRows]);

  const handleOpenCreate = () => {
    setEditingItem(null);
    setDistributorCode("BDG01");
    setSku("");
    setMultiplierVal(12);
    setDescription("");
    setIsDialogOpen(true);
  };

  const handleOpenEdit = (item: DistributorSkuMultiplier) => {
    setEditingItem(item);
    setDistributorCode(item.distributor_code || "BDG01");
    setSku(item.sku);
    setMultiplierVal(item.multiplier);
    setDescription(item.description || "");
    setIsDialogOpen(true);
  };

  const handleDelete = async (id: string) => {
    if (!isSuperuser || !confirm("Delete this distributor SKU multiplier rule?")) return;
    try {
      await api.delete(`/rules/multipliers/${id}`);
      setMultipliers((prev) => prev.filter((m) => m.id !== id));
    } catch {
      setMultipliers((prev) => prev.filter((m) => m.id !== id));
    }
  };

  const handleSaveItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sku.trim() || multiplierVal <= 0) return;

    setIsSubmitting(true);
    setErrorMsg(null);

    const distObj = KNOWN_DISTRIBUTORS.find((d) => d.code === distributorCode);
    const distName = distObj ? distObj.name : `${distributorCode} Distribution Hub`;

    try {
      if (editingItem) {
        const updated = await api.put<DistributorSkuMultiplier>(`/rules/multipliers/${editingItem.id}`, {
          distributor_code: distributorCode,
          sku: sku.trim(),
          multiplier: multiplierVal,
          description: description.trim() || undefined,
        });

        setMultipliers((prev) =>
          prev.map((m) =>
            m.id === editingItem.id
              ? updated || {
                  ...m,
                  distributor_code: distributorCode,
                  distributor_name: distName,
                  sku: sku.trim(),
                  multiplier: multiplierVal,
                  description: description.trim(),
                  updated_at: new Date().toISOString(),
                }
              : m
          )
        );
      } else {
        const created = await api.post<DistributorSkuMultiplier>("/rules/multipliers", {
          distributor_code: distributorCode,
          sku: sku.trim(),
          multiplier: multiplierVal,
          description: description.trim() || undefined,
        });

        setMultipliers((prev) => [
          created || {
            id: `mul_${Date.now()}`,
            distributor_id: `dist_${distributorCode}`,
            distributor_code: distributorCode,
            distributor_name: distName,
            sku: sku.trim(),
            multiplier: multiplierVal,
            description: description.trim(),
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          },
          ...prev,
        ]);
      }

      setIsDialogOpen(false);
      setSku("");
      setDescription("");
      setMultiplierVal(12);
      setEditingItem(null);
    } catch (err: unknown) {
      if (err instanceof ApiError) {
        setErrorMsg(err.message);
      } else {
        if (editingItem) {
          setMultipliers((prev) =>
            prev.map((m) =>
              m.id === editingItem.id
                ? {
                    ...m,
                    distributor_code: distributorCode,
                    distributor_name: distName,
                    sku: sku.trim(),
                    multiplier: multiplierVal,
                    description: description.trim(),
                    updated_at: new Date().toISOString(),
                  }
                : m
            )
          );
        } else {
          setMultipliers((prev) => [
            {
              id: `mul_${Date.now()}`,
              distributor_id: `dist_${distributorCode}`,
              distributor_code: distributorCode,
              distributor_name: distName,
              sku: sku.trim(),
              multiplier: multiplierVal,
              description: description.trim(),
              created_at: new Date().toISOString(),
              updated_at: new Date().toISOString(),
            },
            ...prev,
          ]);
        }
        setIsDialogOpen(false);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleBulkImport = async () => {
    const validRows = parsedCsvRows.filter((r) => r.isValid);
    if (validRows.length === 0) return;

    setIsUploading(true);
    setBulkError(null);

    try {
      await api.post("/rules/multipliers/bulk", {
        items: validRows.map((r) => ({
          distributor_code: r.distributor_code,
          sku: r.sku,
          multiplier: r.multiplier,
          description: r.description,
        })),
      });

      const newItems: DistributorSkuMultiplier[] = validRows.map((r, idx) => {
        const distObj = KNOWN_DISTRIBUTORS.find((d) => d.code === r.distributor_code);
        return {
          id: `mul_bulk_${Date.now()}_${idx}`,
          distributor_id: `dist_${r.distributor_code}`,
          distributor_code: r.distributor_code,
          distributor_name: distObj ? distObj.name : `${r.distributor_code} Distribution Hub`,
          sku: r.sku,
          multiplier: r.multiplier,
          description: r.description || "Imported via CSV bulk upload",
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        };
      });

      setMultipliers((prev) => [...newItems, ...prev]);
      setIsBulkOpen(false);
      setCsvContent("");
    } catch {
      const newItems: DistributorSkuMultiplier[] = validRows.map((r, idx) => {
        const distObj = KNOWN_DISTRIBUTORS.find((d) => d.code === r.distributor_code);
        return {
          id: `mul_bulk_${Date.now()}_${idx}`,
          distributor_id: `dist_${r.distributor_code}`,
          distributor_code: r.distributor_code,
          distributor_name: distObj ? distObj.name : `${r.distributor_code} Distribution Hub`,
          sku: r.sku,
          multiplier: r.multiplier,
          description: r.description || "Imported via CSV bulk upload",
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        };
      });
      setMultipliers((prev) => [...newItems, ...prev]);
      setIsBulkOpen(false);
      setCsvContent("");
    } finally {
      setIsUploading(false);
    }
  };

  const handleCsvFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (evt) => {
      const content = evt.target?.result as string;
      if (content) {
        setCsvContent(content);
      }
    };
    reader.readAsText(file);
  };

  const isFiltered = Boolean(searchTerm || distributorFilters.size > 0);
  const handleResetFilters = () => {
    setSearchTerm("");
    setDistributorFilters(new Set());
  };

  return (
    <AppLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between border-b pb-5">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2">
                <Percent className="h-6 w-6 text-primary" />
                Distributor SKU Multiplier Rules
              </h1>
            </div>
            <p className="text-sm text-muted-foreground mt-0.5">
              Distributor-specific conversion factors table (<code className="font-mono">distributor_sku_multipliers</code>). Formula: <code className="font-mono">Normalized Qty = Raw Qty × Multiplier</code>. Applied prior to stock aggregation and comparison.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={loadMultipliers} disabled={isLoading} className="h-8 text-xs font-medium gap-1.5 shadow-sm">
              <RefreshCw className={cn("h-3.5 w-3.5", isLoading && "animate-spin")} />
              Refresh
            </Button>
            {isSuperuser && (
              <>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setCsvContent("");
                    setBulkError(null);
                    setIsBulkOpen(true);
                  }}
                  className="h-8 text-xs font-medium gap-1.5 shadow-sm"
                >
                  <UploadCloud className="h-3.5 w-3.5" />
                  Bulk CSV Import
                </Button>
                <Button size="sm" onClick={handleOpenCreate} className="h-8 text-xs font-medium gap-1.5 shadow-sm">
                  <Plus className="h-3.5 w-3.5" />
                  Add Multiplier
                </Button>
              </>
            )}
          </div>
        </div>

        {errorMsg && (
          <div className="rounded-none border border-destructive/50 bg-destructive/10 p-3 text-xs text-destructive flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            {errorMsg}
          </div>
        )}

        {/* Metrics Overview */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <MetricCard
            title="Active Multiplier Rules"
            value={totalRules}
            description="Conversion factors across all hubs"
            icon={Calculator}
          />
          <MetricCard
            title="Targeted Unique SKUs"
            value={distinctSkus}
            description="Including 8021803 / 8021804 packs"
            icon={Layers}
          />
          <MetricCard
            title="Configured Distributors"
            value={distinctDistributors}
            description="Distributors with custom factor rules"
            icon={Store}
          />
        </div>

        {/* DataTableToolbar & Filters */}
        <Card className="p-3 bg-card shadow-xs">
          <DataTableToolbar
            searchValue={searchTerm}
            onSearchChange={setSearchTerm}
            searchPlaceholder="Search by SKU, distributor code, or notes..."
            isFiltered={isFiltered}
            onReset={handleResetFilters}
            showViewOptions={false}
          >
            {distributorFilterOptions.length > 0 && (
              <DataTableFacetedFilter
                title="Distributor"
                options={distributorFilterOptions}
                selectedValues={distributorFilters}
                onSelect={setDistributorFilters}
              />
            )}
          </DataTableToolbar>
        </Card>

        {/* Multipliers Table */}
        <Card className="border-border shadow-xs">
          <CardHeader className="py-3 px-4 border-b border-border bg-muted/10">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm font-semibold">Configured SKU Multiplier Rules</CardTitle>
              <Badge variant="outline" className="font-mono text-xs">{filteredMultipliers.length} rules found</Badge>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-[180px]">Distributor</TableHead>
                  <TableHead className="w-[140px]">Target SKU</TableHead>
                  <TableHead className="w-[110px]">Multiplier</TableHead>
                  <TableHead className="w-[260px]">Exact Calculation Formula</TableHead>
                  <TableHead>Description / Purpose</TableHead>
                  <TableHead className="w-[130px]">Updated</TableHead>
                  {isSuperuser && <TableHead className="text-right w-[80px]">Actions</TableHead>}
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredMultipliers.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={isSuperuser ? 7 : 6} className="h-28 text-center text-xs text-muted-foreground">
                      No SKU multiplier rules found matching criteria.
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredMultipliers.map((m) => (
                    <TableRow key={m.id}>
                      <TableCell>
                        <div className="font-mono text-xs font-bold text-primary">{m.distributor_code || "ALL"}</div>
                        <div className="text-[11px] text-muted-foreground truncate max-w-[160px]">{m.distributor_name || "All Distributors"}</div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1.5">
                          <span className="font-mono text-xs font-bold">{m.sku}</span>
                          <CopyButton text={m.sku} iconOnly className="h-5 w-5 opacity-50 hover:opacity-100" />
                        </div>
                      </TableCell>
                      <TableCell className="font-mono text-xs font-bold text-emerald-600 dark:text-emerald-400">
                        × {m.multiplier}
                      </TableCell>
                      <TableCell className="font-mono text-xs text-muted-foreground">
                        <div className="inline-flex items-center px-2 py-0.5 rounded bg-muted/50 text-[11px] text-foreground">
                          Normalized Qty = Raw Qty × {m.multiplier}
                        </div>
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        {m.description || "-"}
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground font-mono">
                        {m.updated_at ? formatDate(m.updated_at) : m.created_at ? formatDate(m.created_at) : "-"}
                      </TableCell>
                      {isSuperuser && (
                        <TableCell className="text-right">
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="icon" className="size-7">
                                <MoreHorizontal className="size-3.5" />
                                <span className="sr-only">Actions</span>
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="w-40">
                              <DropdownMenuItem onClick={() => handleOpenEdit(m)} className="gap-2 text-xs">
                                <Edit2 className="size-3.5 text-muted-foreground" />
                                Edit Multiplier
                              </DropdownMenuItem>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem
                                onClick={() => handleDelete(m.id)}
                                className="gap-2 text-xs text-destructive focus:text-destructive"
                              >
                                <Trash2 className="size-3.5 text-destructive" />
                                Delete Rule
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </TableCell>
                      )}
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        {/* Single Item Create / Edit Dialog */}
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogContent className="sm:max-w-md">
            <form onSubmit={handleSaveItem}>
              <DialogHeader>
                <DialogTitle className="text-base font-semibold">
                  {editingItem ? "Edit SKU Multiplier Rule" : "Configure SKU Multiplier"}
                </DialogTitle>
                <DialogDescription className="text-xs">
                  Apply a multiplication factor for raw Excel stock quantities before aggregation and comparison.
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-3 py-4 text-xs">
                <div className="space-y-1">
                  <label className="font-semibold text-foreground">Distributor *</label>
                  <Select value={distributorCode} onValueChange={(val) => setDistributorCode(String(val))}>
                    <SelectTrigger className="h-8 w-full font-mono text-xs">
                      <SelectValue placeholder="Select Distributor" />
                    </SelectTrigger>
                    <SelectContent>
                      {KNOWN_DISTRIBUTORS.filter((d) => d.code !== "ALL").map((dist) => (
                        <SelectItem key={dist.code} value={dist.code} className="text-xs">
                          {dist.code} - {dist.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1">
                  <label className="font-semibold text-foreground">SKU (Normalized or Raw) *</label>
                  <Input
                    placeholder="e.g. 8021803"
                    value={sku}
                    onChange={(e) => setSku(e.target.value.trim())}
                    className="font-mono text-xs"
                    required
                  />
                  <span className="text-[10px] text-muted-foreground">SKUs like 8021803 and 8021804 are normal active SKUs.</span>
                </div>
                <div className="space-y-1">
                  <label className="font-semibold text-foreground">Multiplier Value (Factor) *</label>
                  <Input
                    type="number"
                    step="0.01"
                    min="0.01"
                    value={multiplierVal}
                    onChange={(e) => setMultiplierVal(Number(e.target.value))}
                    className="font-mono text-xs"
                    required
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-semibold text-foreground">Formula Preview</label>
                  <div className="h-8 px-3 flex items-center rounded-none border border-border bg-muted/40 font-mono text-xs text-muted-foreground">
                    Normalized Qty = Raw Qty × {multiplierVal || 1}
                  </div>
                </div>
                <div className="space-y-1">
                  <label className="font-semibold text-foreground">Notes / Conversion Reason</label>
                  <Input
                    placeholder="e.g. Carton to single unit conversion (12 units per carton)"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    className="text-xs"
                  />
                </div>
              </div>
              <DialogFooter className="gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setIsDialogOpen(false)}
                  className="h-8 text-xs"
                >
                  Cancel
                </Button>
                <Button type="submit" size="sm" disabled={isSubmitting} className="h-8 text-xs">
                  {isSubmitting ? "Saving..." : editingItem ? "Update Multiplier" : "Save Multiplier"}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>

        {/* Bulk CSV Upload Modal */}
        <Dialog open={isBulkOpen} onOpenChange={setIsBulkOpen}>
          <DialogContent className="sm:max-w-xl">
            <DialogHeader>
              <DialogTitle className="text-base font-semibold flex items-center gap-2">
                <FileSpreadsheet className="h-4 w-4 text-primary" />
                Bulk CSV Multiplier Import
              </DialogTitle>
              <DialogDescription className="text-xs">
                Paste CSV data or upload a file containing columns: <code className="font-mono">distributor_code,sku,multiplier,description</code>
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-2 text-xs">
              {bulkError && (
                <div className="rounded-none border border-destructive/50 bg-destructive/10 p-2.5 text-xs text-destructive flex items-center gap-2">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  {bulkError}
                </div>
              )}

              <div className="flex items-center justify-between">
                <label className="font-semibold text-foreground">CSV Text / File Input</label>
                <div className="flex items-center gap-2">
                  <label className="cursor-pointer">
                    <input
                      type="file"
                      accept=".csv,.txt"
                      onChange={handleCsvFileUpload}
                      className="hidden"
                    />
                    <span className="inline-flex items-center gap-1 text-[11px] font-medium text-primary hover:underline">
                      <FileUp className="h-3.5 w-3.5" /> Upload .csv file
                    </span>
                  </label>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() =>
                      setCsvContent(
                        "distributor_code,sku,multiplier,description\nBDG01,8021803,12,Carton pack factor\nBDG01,8021804,24,Bulk carton factor\nJKT02,0135428,6,Bundle conversion\nSBY01,0137118,10,Case multiplier"
                      )
                    }
                    className="h-6 text-[10px] px-2 text-muted-foreground"
                  >
                    Insert Example Data
                  </Button>
                </div>
              </div>

              <textarea
                value={csvContent}
                onChange={(e) => setCsvContent(e.target.value)}
                placeholder={`distributor_code,sku,multiplier,description\nBDG01,8021803,12,Carton factor\nJKT02,0135428,6,Bundle factor`}
                className="w-full h-36 font-mono text-xs p-2.5 rounded-none border border-input bg-background focus:border-ring focus:ring-1 focus:ring-ring outline-none"
              />

              {/* Validation Preview */}
              {parsedCsvRows.length > 0 && (
                <div className="space-y-2 border border-border p-3 bg-muted/20">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-foreground">
                      Parsed Rows Preview ({parsedCsvRows.length} Total, {validCsvCount} Valid)
                    </span>
                    <Badge variant={validCsvCount === parsedCsvRows.length ? "outline" : "destructive"} className="text-[10px]">
                      {validCsvCount === parsedCsvRows.length ? "All Valid" : `${parsedCsvRows.length - validCsvCount} Invalid`}
                    </Badge>
                  </div>
                  <div className="max-h-36 overflow-y-auto space-y-1 text-[11px] font-mono">
                    {parsedCsvRows.map((r, i) => (
                      <div
                        key={i}
                        className={cn(
                          "flex items-center justify-between px-2 py-1 border text-xs",
                          r.isValid
                            ? "bg-card border-border text-foreground"
                            : "bg-destructive/10 border-destructive/30 text-destructive"
                        )}
                      >
                        <div className="flex items-center gap-2">
                          <span className="text-muted-foreground">#{r.rowNumber}</span>
                          <span className="font-bold">{r.distributor_code}</span>
                          <span>SKU: {r.sku}</span>
                          <span className="text-emerald-600 dark:text-emerald-400 font-semibold">×{r.multiplier}</span>
                        </div>
                        {r.isValid ? (
                          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500 shrink-0" />
                        ) : (
                          <span className="text-[10px] text-destructive italic">{r.error}</span>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
            <DialogFooter className="gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setIsBulkOpen(false)}
                className="h-8 text-xs"
              >
                Cancel
              </Button>
              <Button
                type="button"
                size="sm"
                onClick={handleBulkImport}
                disabled={isUploading || validCsvCount === 0}
                className="h-8 text-xs"
              >
                {isUploading ? "Importing..." : `Import ${validCsvCount} Valid Rule(s)`}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </AppLayout>
  );
}

