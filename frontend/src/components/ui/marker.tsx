import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const markerVariants = cva(
  "inline-flex shrink-0 rounded-full",
  {
    variants: {
      variant: {
        default: "bg-primary",
        success: "bg-emerald-500",
        warning: "bg-amber-500",
        destructive: "bg-destructive",
        info: "bg-blue-500",
        neutral: "bg-muted-foreground",
      },
      size: {
        default: "h-2 w-2",
        sm: "h-1.5 w-1.5",
        lg: "h-3 w-3",
      },
      pulse: {
        true: "animate-ping opacity-75",
        false: "",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
      pulse: false,
    },
  }
);

export interface MarkerProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof markerVariants> {
  ping?: boolean;
}

export function Marker({
  className,
  variant,
  size,
  ping = false,
  ...props
}: MarkerProps) {
  if (ping) {
    return (
      <span className="relative flex shrink-0 items-center justify-center">
        <span
          className={cn(
            markerVariants({ variant, size, pulse: true }),
            "absolute inline-flex"
          )}
        />
        <span
          className={cn(
            markerVariants({ variant, size, pulse: false }),
            "relative inline-flex",
            className
          )}
          {...props}
        />
      </span>
    );
  }

  return (
    <span
      className={cn(markerVariants({ variant, size }), className)}
      {...props}
    />
  );
}
