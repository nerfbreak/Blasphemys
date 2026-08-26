import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1 rounded-md border px-2.5 py-0.5 text-xs font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2",
  {
    variants: {
      variant: {
        default:
          "border-transparent bg-primary text-primary-foreground shadow hover:bg-primary/80",
        secondary:
          "border-transparent bg-secondary text-secondary-foreground hover:bg-secondary/80",
        destructive:
          "border-transparent bg-destructive text-destructive-foreground shadow hover:bg-destructive/80",
        error:
          "border-transparent bg-destructive text-destructive-foreground shadow hover:bg-destructive/80",
        outline: "text-foreground",
        success: "border-transparent bg-emerald-600 text-white shadow hover:bg-emerald-700 dark:bg-emerald-500",
        "success-subtle": "border-emerald-500/30 bg-emerald-500/10 text-emerald-500",
        warning: "border-transparent bg-amber-500 text-white shadow hover:bg-amber-600",
        "warning-subtle": "border-amber-500/30 bg-amber-500/10 text-amber-500",
        info: "border-transparent bg-blue-500 text-white shadow hover:bg-blue-600",
        "info-subtle": "border-blue-500/30 bg-blue-500/10 text-blue-500",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {
  size?: "default" | "sm" | "xs";
  isLoading?: boolean;
}

function Badge({ className, variant, size, isLoading, children, ...props }: BadgeProps) {
  return (
    <div className={cn(badgeVariants({ variant }), size === "sm" && "text-[10px] px-1.5 py-0", size === "xs" && "text-[9px] px-1 py-0", className)} {...props}>
      {isLoading && <Loader2 className="size-3 animate-spin shrink-0" />}
      {children}
    </div>
  );
}

export { Badge, badgeVariants };
