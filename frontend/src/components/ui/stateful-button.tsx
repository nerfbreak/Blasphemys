"use client";

import * as React from "react";
import { motion, AnimatePresence } from "motion/react";
import { Loader2, Check, AlertCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import { ButtonProps, buttonVariants } from "@/components/ui/button";

export type ButtonStatus = "idle" | "loading" | "success" | "error";

export interface StatefulButtonProps
  extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, "children"> {
  status?: ButtonStatus;
  idleText?: React.ReactNode;
  loadingText?: React.ReactNode;
  successText?: React.ReactNode;
  errorText?: React.ReactNode;
  variant?: ButtonProps["variant"];
  size?: ButtonProps["size"];
  className?: string;
  icon?: React.ReactNode;
}

export const StatefulButton = React.forwardRef<
  HTMLButtonElement,
  StatefulButtonProps
>(
  (
    {
      status = "idle",
      idleText = "Submit",
      loadingText = "Processing...",
      successText = "Success",
      errorText = "Failed",
      variant = "default",
      size = "default",
      className,
      icon,
      disabled,
      ...props
    },
    ref
  ) => {
    return (
      <button
        ref={ref}
        disabled={disabled || status === "loading"}
        className={cn(
          buttonVariants({
            variant:
              status === "success"
                ? "success"
                : status === "error"
                ? "destructive"
                : variant,
            size,
          }),
          "relative overflow-hidden transition-all duration-200 min-w-[120px]",
          className
        )}
        {...props}
      >
        <AnimatePresence mode="wait" initial={false}>
          {status === "idle" && (
            <motion.span
              key="idle"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.15 }}
              className="inline-flex items-center gap-2"
            >
              {icon}
              {idleText}
            </motion.span>
          )}

          {status === "loading" && (
            <motion.span
              key="loading"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.15 }}
              className="inline-flex items-center gap-2"
            >
              <Loader2 className="h-4 w-4 animate-spin" />
              {loadingText}
            </motion.span>
          )}

          {status === "success" && (
            <motion.span
              key="success"
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.15 }}
              className="inline-flex items-center gap-1.5"
            >
              <Check className="h-4 w-4" />
              {successText}
            </motion.span>
          )}

          {status === "error" && (
            <motion.span
              key="error"
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.15 }}
              className="inline-flex items-center gap-1.5"
            >
              <AlertCircle className="h-4 w-4" />
              {errorText}
            </motion.span>
          )}
        </AnimatePresence>
      </button>
    );
  }
);

StatefulButton.displayName = "StatefulButton";
