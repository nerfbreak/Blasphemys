"use client";

import * as React from "react";
import { Search, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  DataTableViewOptions,
  type ColumnToggleItem,
  type DataTableViewOptionsProps,
} from "@/components/ui/data-table-view-options";

export interface DataTableToolbarProps {
  searchValue?: string;
  onSearchChange?: (value: string) => void;
  searchPlaceholder?: string;
  isFiltered?: boolean;
  onReset?: () => void;
  children?: React.ReactNode;
  actions?: React.ReactNode;
  columns?: ColumnToggleItem[];
  table?: DataTableViewOptionsProps["table"] & {
    getState?: () => { globalFilter?: unknown };
    setGlobalFilter?: (val: unknown) => void;
    resetColumnFilters?: () => void;
  };
  showViewOptions?: boolean;
  className?: string;
}

export function DataTableToolbar({
  searchValue: controlledSearchValue,
  onSearchChange,
  searchPlaceholder = "Filter records...",
  isFiltered: controlledIsFiltered,
  onReset,
  children,
  actions,
  columns,
  table,
  showViewOptions = true,
  className,
}: DataTableToolbarProps) {
  const isFiltered = React.useMemo(() => {
    if (typeof controlledIsFiltered === "boolean") {
      return controlledIsFiltered;
    }
    if (controlledSearchValue && controlledSearchValue.length > 0) {
      return true;
    }
    return false;
  }, [controlledIsFiltered, controlledSearchValue]);

  const handleSearch = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    if (onSearchChange) {
      onSearchChange(val);
    }
    if (table && typeof table.setGlobalFilter === "function") {
      table.setGlobalFilter(val);
    }
  };

  const handleReset = () => {
    if (onReset) {
      onReset();
    }
    if (onSearchChange) {
      onSearchChange("");
    }
    if (table) {
      if (typeof table.setGlobalFilter === "function") {
        table.setGlobalFilter("");
      }
      if (typeof table.resetColumnFilters === "function") {
        table.resetColumnFilters();
      }
    }
  };

  return (
    <div className={`flex flex-wrap items-center justify-between gap-2 ${className || ""}`}>
      <div className="flex flex-1 flex-wrap items-center gap-2">
        <div className="relative w-full sm:w-[220px] lg:w-[280px]">
          <Search className="absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground pointer-events-none" />
          <Input
            placeholder={searchPlaceholder}
            value={controlledSearchValue ?? ""}
            onChange={handleSearch}
            className="h-8 pl-8 text-xs bg-background/50 border-border/80 focus-visible:bg-background"
          />
        </div>

        {children}

        {isFiltered && (
          <Button
            variant="ghost"
            onClick={handleReset}
            size="sm"
            className="h-8 px-2 text-xs text-muted-foreground hover:text-foreground lg:px-3"
          >
            Reset
            <X className="ml-1.5 size-3.5" />
          </Button>
        )}
      </div>

      <div className="flex items-center gap-2">
        {actions}
        {showViewOptions && (
          <DataTableViewOptions columns={columns} table={table} />
        )}
      </div>
    </div>
  );
}
