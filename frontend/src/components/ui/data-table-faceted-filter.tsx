"use client";

import * as React from "react";
import { Check, PlusCircle, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Separator } from "@/components/ui/separator";

export interface DataTableFacetedFilterOption {
  label: string;
  value: string;
  icon?: React.ComponentType<{ className?: string }>;
  count?: number;
}

export interface DataTableFacetedFilterProps {
  title?: string;
  options: DataTableFacetedFilterOption[];
  selectedValues?: Set<string> | string[];
  onSelect?: (values: Set<string>) => void;
  // Compatibility with TanStack / Shadcn Column interface
  column?: {
    getFilterValue: () => unknown;
    setFilterValue: (val: unknown) => void;
  };
}

export function DataTableFacetedFilter({
  title,
  options,
  selectedValues: controlledSelectedValues,
  onSelect,
  column,
}: DataTableFacetedFilterProps) {
  const selectedValues = React.useMemo(() => {
    if (controlledSelectedValues) {
      return controlledSelectedValues instanceof Set
        ? controlledSelectedValues
        : new Set(controlledSelectedValues);
    }
    if (column) {
      const filterVal = column.getFilterValue();
      if (filterVal instanceof Set) {
        return filterVal as Set<string>;
      }
      if (Array.isArray(filterVal)) {
        return new Set(filterVal as string[]);
      }
      if (typeof filterVal === "string" && filterVal.length > 0) {
        return new Set([filterVal]);
      }
    }
    return new Set<string>();
  }, [controlledSelectedValues, column]);

  const handleSelect = (value: string) => {
    const nextValues = new Set(selectedValues);
    if (nextValues.has(value)) {
      nextValues.delete(value);
    } else {
      nextValues.add(value);
    }

    if (onSelect) {
      onSelect(nextValues);
    }
    if (column) {
      const filterValues = Array.from(nextValues);
      column.setFilterValue(filterValues.length ? filterValues : undefined);
    }
  };

  const handleClear = () => {
    const emptySet = new Set<string>();
    if (onSelect) {
      onSelect(emptySet);
    }
    if (column) {
      column.setFilterValue(undefined);
    }
  };

  return (
    <Popover>
      <PopoverTrigger
        render={
          <Button
            variant="outline"
            size="sm"
            className="h-8 border-dashed border-border/80 bg-background text-xs font-medium hover:border-border"
          />
        }
      >
        <PlusCircle className="size-3.5 text-muted-foreground" />
        {title && <span className="text-xs">{title}</span>}
        {selectedValues?.size > 0 && (
          <>
            <Separator orientation="vertical" className="mx-1 h-4 bg-border" />
            <Badge
              variant="secondary"
              className="rounded-none px-1 font-mono text-[10px] font-normal lg:hidden"
            >
              {selectedValues.size}
            </Badge>
            <div className="hidden gap-1 lg:flex">
              {selectedValues.size > 2 ? (
                <Badge
                  variant="secondary"
                  className="rounded-none px-1 font-mono text-[10px] font-normal"
                >
                  {selectedValues.size} selected
                </Badge>
              ) : (
                options
                  .filter((option) => selectedValues.has(option.value))
                  .map((option) => (
                    <Badge
                      variant="secondary"
                      key={option.value}
                      className="rounded-none px-1.5 font-normal text-[10px]"
                    >
                      {option.label}
                    </Badge>
                  ))
              )}
            </div>
          </>
        )}
      </PopoverTrigger>
      <PopoverContent className="w-[200px] p-1" align="start">
        <div className="flex flex-col gap-0.5">
          {options.map((option) => {
            const isSelected = selectedValues.has(option.value);
            return (
              <button
                type="button"
                key={option.value}
                onClick={() => handleSelect(option.value)}
                className={cn(
                  "relative flex w-full cursor-pointer items-center gap-2 rounded-none px-2 py-1.5 text-xs select-none outline-none transition-colors hover:bg-accent hover:text-accent-foreground text-left",
                  isSelected && "bg-accent/50 text-accent-foreground font-medium"
                )}
              >
                <div
                  className={cn(
                    "flex size-3.5 items-center justify-center border border-muted-foreground/40 transition-colors",
                    isSelected
                      ? "bg-primary border-primary text-primary-foreground"
                      : "opacity-60"
                  )}
                >
                  {isSelected && <Check className="size-3 stroke-[2.5]" />}
                </div>
                {option.icon && (
                  <option.icon className="size-3.5 text-muted-foreground shrink-0" />
                )}
                <span className="truncate flex-1">{option.label}</span>
                {typeof option.count === "number" && (
                  <span className="ml-auto font-mono text-[10px] text-muted-foreground">
                    {option.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {selectedValues.size > 0 && (
          <>
            <Separator className="my-1 bg-border" />
            <button
              type="button"
              onClick={handleClear}
              className="flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-none px-2 py-1.5 text-xs text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
            >
              <X className="size-3" />
              <span>Clear filters</span>
            </button>
          </>
        )}
      </PopoverContent>
    </Popover>
  );
}
