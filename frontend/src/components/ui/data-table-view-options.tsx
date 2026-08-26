"use client";

import * as React from "react";
import { SlidersHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export interface ColumnToggleItem {
  id: string;
  label?: string;
  isVisible: boolean;
  canHide?: boolean;
  toggleVisibility?: (value?: boolean) => void;
}

export interface DataTableViewOptionsProps {
  columns?: ColumnToggleItem[];
  table?: {
    getAllColumns?: () => Array<{
      id: string;
      getCanHide: () => boolean;
      getIsVisible: () => boolean;
      toggleVisibility: (value?: boolean) => void;
    }>;
  };
  title?: string;
}

export function DataTableViewOptions({
  columns,
  table,
  title = "View",
}: DataTableViewOptionsProps) {
  const normalizedColumns: ColumnToggleItem[] = React.useMemo(() => {
    if (columns) {
      return columns;
    }

    if (table && typeof table.getAllColumns === "function") {
      return table
        .getAllColumns()
        .filter((col) => typeof col.getCanHide !== "function" || col.getCanHide())
        .map((col) => ({
          id: col.id,
          label: col.id,
          isVisible: typeof col.getIsVisible === "function" ? col.getIsVisible() : true,
          toggleVisibility: (val?: boolean) => col.toggleVisibility(val),
        }));
    }

    return [];
  }, [columns, table]);

  if (normalizedColumns.length === 0) {
    return null;
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            variant="outline"
            size="sm"
            className="ml-auto hidden h-8 gap-2 border-border/80 bg-background text-xs font-medium lg:flex"
          />
        }
      >
        <SlidersHorizontal className="size-3.5 text-muted-foreground" />
        <span>{title}</span>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-[160px]">
        <DropdownMenuGroup>
          <DropdownMenuLabel className="text-[10px] font-mono uppercase tracking-wider text-muted-foreground">
            Toggle columns
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          {normalizedColumns.map((column) => (
            <DropdownMenuCheckboxItem
              key={column.id}
              className="capitalize text-xs cursor-pointer"
              checked={column.isVisible}
              onCheckedChange={(value) => {
                if (column.toggleVisibility) {
                  column.toggleVisibility(!!value);
                }
              }}
            >
              {column.label || column.id}
            </DropdownMenuCheckboxItem>
          ))}
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
