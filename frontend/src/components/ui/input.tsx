import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { useRender } from "@base-ui/react/use-render";
import { mergeProps } from "@base-ui/react/merge-props";
import { cn } from "@/lib/utils";

const inputVariants = cva(
  "flex w-full rounded-none border border-input bg-transparent px-2.5 py-1 text-xs shadow-xs transition-colors file:border-0 file:bg-transparent file:text-xs file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:border-ring focus-visible:ring-1 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50",
  {
    variants: {
      size: {
        default: "h-8 text-xs",
        sm: "h-7 text-[11px] px-2",
        lg: "h-9 text-sm px-3",
      },
    },
    defaultVariants: {
      size: "default",
    },
  }
);

export interface InputProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "size">,
    VariantProps<typeof inputVariants> {
  render?: useRender.ComponentProps<"input">["render"];
}

const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, type, size = "default", render, ...props }, ref) => {
    return useRender({
      defaultTagName: "input",
      ref,
      props: mergeProps<"input">(
        {
          type,
          className: cn(inputVariants({ size }), className),
        },
        props
      ),
      render,
      state: { slot: "input" },
    });
  }
);
Input.displayName = "Input";

export { Input, inputVariants };
