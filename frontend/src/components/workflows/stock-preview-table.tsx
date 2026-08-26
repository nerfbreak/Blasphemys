"use client";

import React, { useState, useMemo } from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { CopyButton } from "@/components/ui/copy-button";
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
  PaginationEllipsis,
} from "@/components/ui/pagination";
import {
  Search,
  ArrowUpDown,
  CheckCircle2,
  AlertTriangle,
  Boxes,
  Diff,
} from "lucide-react";
import { cn } from "@/lib/utils";

export interface StockDifferenceRow {
  sku: string;
  description: string;
  distributor_stock: number;
  newspage_stock: number;
  selisih: number;
  status: "MATCH" | "MISMATCH";
  uom?: string;
  multiplier_applied?: number;
  reason?: string;
  is_valid?: boolean;
}

interface StockPreviewTableProps {
  items: StockDifferenceRow[];
  filterMode?: "ALL" | "MISMATCH_ONLY" | "MATCH_ONLY";
  onFilterModeChange?: (mode: "ALL" | "MISMATCH_ONLY" | "MATCH_ONLY") => void;
  pageSize?: number;
  className?: string;
}

export function StockPreviewTable({
  items,
  filterMode = "ALL",
  onFilterModeChange,
  pageSize = 15,
  className,
}: StockPreviewTableProps) {
  const [internalFilterMode, setInternalFilterMode] = useState<"ALL" | "MISMATCH_ONLY" | "MATCH_ONLY">(filterMode);
  const [search, setSearch] = useState("");
  const [sortField, setSortField] = useState<keyof StockDifferenceRow>("sku");
  const [sortAsc, setSortAsc] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);

  const effectiveFilterMode = onFilterModeChange ? filterMode : internalFilterMode;

  const handleFilterChange = (mode: "ALL" | "MISMATCH_ONLY" | "MATCH_ONLY") => {
    if (onFilterModeChange) {
      onFilterModeChange(mode);
    } else {
      setInternalFilterMode(mode);
    }
    setCurrentPage(1);
  };

  const stats = useMemo(() => {
    const total = items.length;
    let matchCount = 0;
    let mismatchCount = 0;
    let netDifference = 0;

    for (const item of items) {
      if (item.selisih === 0 || item.status === "MATCH") {
        matchCount++;
      } else {
        mismatchCount++;
      }
      netDifference += item.selisih || 0;
    }

    return { total, matchCount, mismatchCount, netDifference };
  }, [items]);

  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      const isMismatch = item.selisih !== 0 || item.status === "MISMATCH";
      if (effectiveFilterMode === "MISMATCH_ONLY" && !isMismatch) return false;
      if (effectiveFilterMode === "MATCH_ONLY" && isMismatch) return false;

      if (!search.trim()) return true;
      const q = search.trim().toLowerCase();
      return (
        item.sku.toLowerCase().includes(q) ||
        (item.description && item.description.toLowerCase().includes(q))
      );
    });
  }, [items, effectiveFilterMode, search]);

  const handleSort = (field: keyof StockDifferenceRow) => {
    if (sortField === field) {
      setSortAsc(!sortAsc);
    } else {
      setSortField(field);
      setSortAsc(true);
    }
  };

  const sortedItems = useMemo(() => {
    return [...filteredItems].sort((a, b) => {
      const valA = a[sortField];
      const valB = b[sortField];

      if (valA === undefined || valB === undefined) return 0;

      if (typeof valA === "number" && typeof valB === "number") {
        return sortAsc ? valA - valB : valB - valA;
      }

      const strA = String(valA).toLowerCase();
      const strB = String(valB).toLowerCase();
      return sortAsc ? strA.localeCompare(strB) : strB.localeCompare(strA);
    });
  }, [filteredItems, sortField, sortAsc]);

  const totalPages = Math.max(1, Math.ceil(sortedItems.length / pageSize));
  const validPage = Math.min(currentPage, totalPages);

  const paginatedItems = useMemo(() => {
    const start = (validPage - 1) * pageSize;
    return sortedItems.slice(start, start + pageSize);
  }, [sortedItems, validPage, pageSize]);

  return (
    <div className={cn("space-y-4", className)}>
      {/* 1. Metric Summary Chips */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="flex items-center gap-3 rounded-none border border-border bg-card/60 p-3 shadow-xs">
          <div className="p-2 bg-muted rounded-none border border-border shrink-0">
            <Boxes className="h-4 w-4 text-foreground" />
          </div>
          <div className="min-w-0">
            <p className="text-[11px] font-mono text-muted-foreground uppercase tracking-wider">Total SKUs</p>
            <p className="text-base font-bold font-mono text-foreground leading-none mt-1">
              {stats.total.toLocaleString()}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 rounded-none border border-border bg-card/60 p-3 shadow-xs">
          <div className="p-2 bg-emerald-500/10 border border-emerald-500/20 text-emerald-500 rounded-none shrink-0">
            <CheckCircle2 className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <p className="text-[11px] font-mono text-muted-foreground uppercase tracking-wider">Match SKUs</p>
            <p className="text-base font-bold font-mono text-emerald-500 leading-none mt-1">
              {stats.matchCount.toLocaleString()}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 rounded-none border border-border bg-card/60 p-3 shadow-xs">
          <div className="p-2 bg-rose-500/10 border border-rose-500/20 text-rose-400 rounded-none shrink-0">
            <AlertTriangle className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <p className="text-[11px] font-mono text-muted-foreground uppercase tracking-wider">Mismatch SKUs</p>
            <p className="text-base font-bold font-mono text-rose-400 leading-none mt-1">
              {stats.mismatchCount.toLocaleString()}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 rounded-none border border-border bg-card/60 p-3 shadow-xs">
          <div className="p-2 bg-blue-500/10 border border-blue-500/20 text-blue-400 rounded-none shrink-0">
            <Diff className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <p className="text-[11px] font-mono text-muted-foreground uppercase tracking-wider">Net Difference</p>
            <p
              className={cn(
                "text-base font-bold font-mono leading-none mt-1",
                stats.netDifference === 0
                  ? "text-muted-foreground"
                  : stats.netDifference > 0
                  ? "text-cyan-400"
                  : "text-rose-400"
              )}
            >
              {stats.netDifference > 0 ? `+${stats.netDifference.toLocaleString()}` : stats.netDifference.toLocaleString()}
            </p>
          </div>
        </div>
      </div>

      {/* 2. Controls: Search + Filter Toggles */}
      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between pt-1">
        <div className="relative w-full max-w-sm">
          <Search className="absolute left-2.5 top-2.5 size-3.5 text-muted-foreground" />
          <Input
            type="text"
            placeholder="Search SKU or description..."
            className="pl-8 text-xs font-mono h-8 bg-card border-border/80 rounded-none"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setCurrentPage(1);
            }}
          />
        </div>

        {/* Filter Toggle Segment */}
        <div className="flex rounded-none bg-muted/60 p-0.5 border border-border/70 text-xs font-mono">
          <button
            type="button"
            onClick={() => handleFilterChange("ALL")}
            className={cn(
              "px-3 py-1 rounded-none transition-all cursor-pointer",
              effectiveFilterMode === "ALL"
                ? "bg-card text-foreground font-bold shadow-xs border border-border/80"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            All ({stats.total})
          </button>
          <button
            type="button"
            onClick={() => handleFilterChange("MISMATCH_ONLY")}
            className={cn(
              "px-3 py-1 rounded-none transition-all cursor-pointer flex items-center gap-1.5",
              effectiveFilterMode === "MISMATCH_ONLY"
                ? "bg-rose-500/15 text-rose-400 font-bold border border-rose-500/30"
                : "text-rose-400/80 hover:text-rose-400"
            )}
          >
            Mismatches Only ({stats.mismatchCount})
          </button>
          <button
            type="button"
            onClick={() => handleFilterChange("MATCH_ONLY")}
            className={cn(
              "px-3 py-1 rounded-none transition-all cursor-pointer flex items-center gap-1.5",
              effectiveFilterMode === "MATCH_ONLY"
                ? "bg-emerald-500/15 text-emerald-400 font-bold border border-emerald-500/30"
                : "text-emerald-400/80 hover:text-emerald-400"
            )}
          >
            Matches Only ({stats.matchCount})
          </button>
        </div>
      </div>

      {/* 3. High-Contrast Data Table */}
      <div className="rounded-none border border-border/80 overflow-hidden bg-card/60">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/40 hover:bg-muted/40 border-b border-border/70">
              <TableHead className="w-[140px] cursor-pointer select-none" onClick={() => handleSort("sku")}>
                <div className="flex items-center gap-1 font-mono text-[11px] font-bold">
                  SKU <ArrowUpDown className="size-3 text-muted-foreground" />
                </div>
              </TableHead>
              <TableHead className="cursor-pointer select-none" onClick={() => handleSort("description")}>
                <div className="flex items-center gap-1 font-mono text-[11px] font-bold">
                  Description <ArrowUpDown className="size-3 text-muted-foreground" />
                </div>
              </TableHead>
              <TableHead
                className="text-right cursor-pointer select-none w-[130px]"
                onClick={() => handleSort("distributor_stock")}
              >
                <div className="flex items-center justify-end gap-1 font-mono text-[11px] font-bold">
                  Distributor Qty <ArrowUpDown className="size-3 text-muted-foreground" />
                </div>
              </TableHead>
              <TableHead
                className="text-right cursor-pointer select-none w-[130px]"
                onClick={() => handleSort("newspage_stock")}
              >
                <div className="flex items-center justify-end gap-1 font-mono text-[11px] font-bold">
                  Newspage Qty <ArrowUpDown className="size-3 text-muted-foreground" />
                </div>
              </TableHead>
              <TableHead
                className="text-right cursor-pointer select-none w-[110px]"
                onClick={() => handleSort("selisih")}
              >
                <div className="flex items-center justify-end gap-1 font-mono text-[11px] font-bold">
                  Selisih <ArrowUpDown className="size-3 text-muted-foreground" />
                </div>
              </TableHead>
              <TableHead className="w-[110px] text-center font-mono text-[11px] font-bold select-none">Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {paginatedItems.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="text-center py-8 text-xs font-mono text-muted-foreground">
                  No stock items match your filter or search criteria.
                </TableCell>
              </TableRow>
            ) : (
              paginatedItems.map((item, idx) => {
                const isMismatch = item.selisih !== 0 || item.status === "MISMATCH";
                return (
                  <TableRow
                    key={`${item.sku}-${idx}`}
                    className={cn(
                      "hover:bg-muted/30 border-b border-border/40 transition-colors",
                      isMismatch && "bg-rose-500/[0.03]"
                    )}
                  >
                    <TableCell className="font-mono text-xs font-bold text-foreground py-2.5">
                      <div className="flex items-center gap-1">
                        <span>{item.sku}</span>
                        <CopyButton text={item.sku} iconOnly tooltipText="Copy SKU" />
                      </div>
                    </TableCell>
                    <TableCell className="text-xs py-2.5">
                      <div className="font-medium text-foreground">{item.description || "-"}</div>
                      {item.multiplier_applied && item.multiplier_applied !== 1 ? (
                        <div className="text-[10px] text-cyan-400 font-mono mt-0.5">
                          Multiplier: {item.multiplier_applied}x
                        </div>
                      ) : null}
                    </TableCell>
                    <TableCell className="font-mono text-xs text-right text-foreground py-2.5">
                      {item.distributor_stock.toLocaleString()}
                    </TableCell>
                    <TableCell className="font-mono text-xs text-right text-foreground py-2.5">
                      {item.newspage_stock.toLocaleString()}
                    </TableCell>
                    <TableCell
                      className={cn(
                        "font-mono text-xs text-right font-bold py-2.5",
                        item.selisih === 0
                          ? "text-muted-foreground"
                          : item.selisih > 0
                          ? "text-cyan-400"
                          : "text-rose-400"
                      )}
                    >
                      {item.selisih > 0 ? `+${item.selisih.toLocaleString()}` : item.selisih.toLocaleString()}
                    </TableCell>
                    <TableCell className="text-center py-2.5">
                      {!isMismatch ? (
                        <Badge variant="success-subtle" size="sm" className="font-mono text-[10px] rounded-none">
                          MATCH
                        </Badge>
                      ) : (
                        <Badge variant="error" size="sm" className="font-mono text-[10px] rounded-none">
                          MISMATCH
                        </Badge>
                      )}
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </div>

      {/* 4. Client-side Pagination Footer */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-2 text-xs font-mono text-muted-foreground pt-1">
        <div>
          Showing {paginatedItems.length > 0 ? (validPage - 1) * pageSize + 1 : 0} to{" "}
          {Math.min(validPage * pageSize, sortedItems.length)} of {sortedItems.length} items
          {sortedItems.length !== items.length && ` (filtered from ${items.length} total)`}
        </div>

        {totalPages > 1 && (
          <div className="flex items-center gap-1">
            <Button
              variant="outline"
              size="xs"
              disabled={validPage <= 1}
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              className="h-7 px-2 text-[11px] font-mono cursor-pointer rounded-none"
            >
              Previous
            </Button>
            <div className="px-2 text-xs font-mono text-foreground font-semibold">
              {validPage} / {totalPages}
            </div>
            <Button
              variant="outline"
              size="xs"
              disabled={validPage >= totalPages}
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              className="h-7 px-2 text-[11px] font-mono cursor-pointer rounded-none"
            >
              Next
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}

