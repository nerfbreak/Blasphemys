"use client";

import React, { useState } from "react";
import { cn } from "@/lib/utils";

interface BackgroundRippleEffectProps {
  rows?: number;
  cols?: number;
  cellSize?: number;
  className?: string;
  children?: React.ReactNode;
}

interface DivGridProps {
  rows: number;
  cols: number;
  cellSize: number;
  borderColor: string;
  fillColor: string;
  clickedCell?: { row: number; col: number } | null;
  onCellClick?: (row: number, col: number) => void;
  interactive?: boolean;
  className?: string;
}

export const DivGrid = React.memo(function DivGrid({
  rows,
  cols,
  cellSize,
  borderColor,
  fillColor,
  clickedCell,
  onCellClick,
  interactive = true,
  className,
}: DivGridProps) {
  return (
    <div
      className={cn("relative grid select-none", className)}
      style={{
        gridTemplateColumns: `repeat(${cols}, ${cellSize}px)`,
        gridTemplateRows: `repeat(${rows}, ${cellSize}px)`,
        width: `${cols * cellSize}px`,
        height: `${rows * cellSize}px`,
      }}
    >
      {Array.from({ length: rows }).map((_, r) =>
        Array.from({ length: cols }).map((_, c) => {
          let delay = 0;
          let isRippling = false;

          if (clickedCell) {
            const distance = Math.hypot(clickedCell.row - r, clickedCell.col - c);
            delay = distance * 55;
            isRippling = true;
          }

          return (
            <div
              key={`${r}-${c}`}
              onClick={() => interactive && onCellClick?.(r, c)}
              style={
                {
                  "--delay": `${delay}ms`,
                  "--duration": "600ms",
                  borderColor: borderColor,
                  backgroundColor: fillColor,
                } as React.CSSProperties
              }
              className={cn(
                "border-[0.5px] transition-colors duration-150",
                interactive && "cursor-pointer hover:bg-primary/20 hover:border-primary/40",
                isRippling && "animate-cell-ripple"
              )}
            />
          );
        })
      )}
    </div>
  );
});

export function BackgroundRippleEffect({
  rows = 12,
  cols = 32,
  cellSize = 48,
  className,
  children,
}: BackgroundRippleEffectProps) {
  const [clickedCell, setClickedCell] = useState<{ row: number; col: number } | null>(null);

  const handleCellClick = (r: number, c: number) => {
    setClickedCell({ row: r, col: c });
  };

  return (
    <div
      className={cn(
        "relative flex min-h-screen w-full items-center justify-center overflow-hidden bg-background",
        className
      )}
    >
      {/* Background Interactive Grid with Ripple Animation */}
      <div className="absolute inset-0 flex items-center justify-center opacity-70">
        <DivGrid
          rows={rows}
          cols={cols}
          cellSize={cellSize}
          borderColor="rgba(255, 255, 255, 0.07)"
          fillColor="rgba(255, 255, 255, 0.015)"
          clickedCell={clickedCell}
          onCellClick={handleCellClick}
          interactive={true}
        />
        {/* Radial mask to blend edges smoothly into background */}
        <div className="pointer-events-none absolute inset-0 bg-radial from-transparent via-background/60 to-background" />
      </div>

      {/* Foreground Content */}
      <div className="relative z-10 w-full">{children}</div>
    </div>
  );
}
