"use client";

import * as React from "react";
import { Button, ButtonProps } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export interface HoldConfirmButtonProps extends Omit<ButtonProps, "onAnimationEnd"> {
  holdDurationMs?: number;
  onConfirm: () => void;
  confirmingText?: string;
  defaultText?: React.ReactNode;
}

export function HoldConfirmButton({
  holdDurationMs = 1500,
  onConfirm,
  confirmingText = "Hold to confirm...",
  defaultText = "Hold to cancel",
  className,
  variant = "destructive",
  disabled,
  children,
  ...props
}: HoldConfirmButtonProps) {
  const [progress, setProgress] = React.useState(0);
  const [isHolding, setIsHolding] = React.useState(false);
  const startTimeRef = React.useRef<number | null>(null);
  const animationFrameRef = React.useRef<number | null>(null);

  const stopHolding = React.useCallback(() => {
    setIsHolding(false);
    setProgress(0);
    startTimeRef.current = null;
    if (animationFrameRef.current !== null) {
      cancelAnimationFrame(animationFrameRef.current);
      animationFrameRef.current = null;
    }
  }, []);

  const startHolding = React.useCallback(() => {
    if (disabled) return;
    setIsHolding(true);
    startTimeRef.current = performance.now();

    const frame = (now: number) => {
      if (!startTimeRef.current) return;
      const elapsed = now - startTimeRef.current;
      const current = Math.min((elapsed / holdDurationMs) * 100, 100);
      setProgress(current);

      if (current >= 100) {
        stopHolding();
        onConfirm();
      } else {
        animationFrameRef.current = requestAnimationFrame(frame);
      }
    };

    animationFrameRef.current = requestAnimationFrame(frame);
  }, [disabled, holdDurationMs, onConfirm, stopHolding]);

  React.useEffect(() => {
    return () => {
      if (animationFrameRef.current !== null) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, []);

  return (
    <Button
      variant={variant}
      disabled={disabled}
      onMouseDown={startHolding}
      onMouseUp={stopHolding}
      onMouseLeave={stopHolding}
      onTouchStart={startHolding}
      onTouchEnd={stopHolding}
      className={cn("relative overflow-hidden select-none cursor-pointer", className)}
      {...props}
    >
      {/* Background progress fill */}
      <div
        className="absolute inset-0 bg-white/20 dark:bg-white/10 pointer-events-none transition-all duration-75"
        style={{
          width: `${progress}%`,
          left: 0,
        }}
      />
      <span className="relative z-10 flex items-center gap-1.5 text-xs font-semibold">
        {isHolding ? confirmingText : children || defaultText}
      </span>
    </Button>
  );
}
