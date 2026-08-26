import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { useRender } from "@base-ui/react/use-render";
import { mergeProps } from "@base-ui/react/merge-props";
import { cn } from "@/lib/utils";

const alertVariants = cva(
  "relative w-full rounded-none border px-4 py-3 text-xs [&>svg+div]:translate-y-[-2px] [&>svg]:absolute [&>svg]:left-3.5 [&>svg]:top-3 [&>svg]:text-foreground [&>svg~*]:pl-6",
  {
    variants: {
      variant: {
        default: "bg-background text-foreground border-border",
        destructive:
          "border-destructive/40 bg-destructive/10 text-destructive dark:border-destructive/50 [&>svg]:text-destructive",
        error:
          "border-destructive/40 bg-destructive/10 text-destructive dark:border-destructive/50 [&>svg]:text-destructive",
        success:
          "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 [&>svg]:text-emerald-600",
        warning:
          "border-amber-500/40 bg-amber-500/10 text-amber-800 dark:text-amber-300 [&>svg]:text-amber-600",
        info:
          "border-blue-500/40 bg-blue-500/10 text-blue-800 dark:text-blue-300 [&>svg]:text-blue-600",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
);

export interface AlertProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof alertVariants> {
  render?: useRender.ComponentProps<"div">["render"];
}

const Alert = React.forwardRef<HTMLDivElement, AlertProps>(
  ({ className, variant, render, ...props }, ref) => {
    return useRender({
      defaultTagName: "div",
      ref,
      props: mergeProps<"div">(
        {
          role: "alert",
          className: cn(alertVariants({ variant }), className),
        },
        props
      ),
      render,
      state: { slot: "alert" },
    });
  }
);
Alert.displayName = "Alert";

const AlertTitle = React.forwardRef<
  HTMLParagraphElement,
  React.HTMLAttributes<HTMLHeadingElement> & { render?: useRender.ComponentProps<"h5">["render"] }
>(({ className, render, ...props }, ref) => {
  return useRender({
    defaultTagName: "h5",
    ref,
    props: mergeProps<"h5">(
      {
        className: cn("mb-1 font-semibold leading-none tracking-tight text-xs", className),
      },
      props
    ),
    render,
    state: { slot: "alert-title" },
  });
});
AlertTitle.displayName = "AlertTitle";

const AlertDescription = React.forwardRef<
  HTMLParagraphElement,
  React.HTMLAttributes<HTMLParagraphElement> & { render?: useRender.ComponentProps<"div">["render"] }
>(({ className, render, ...props }, ref) => {
  return useRender({
    defaultTagName: "div",
    ref,
    props: mergeProps<"div">(
      {
        className: cn("text-xs leading-relaxed text-muted-foreground", className),
      },
      props
    ),
    render,
    state: { slot: "alert-description" },
  });
});
AlertDescription.displayName = "AlertDescription";

export { Alert, AlertTitle, AlertDescription };
