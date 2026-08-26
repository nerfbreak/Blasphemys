"use client";

import * as React from "react";
import { Checkbox as CheckboxPrimitive } from "@base-ui/react/checkbox";
import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

function Checkbox({
  className,
  children,
  asChild = false,
  render,
  ...props
}: CheckboxPrimitive.Root.Props & { asChild?: boolean }) {
  if (asChild && React.isValidElement(children)) {
    return (
      <CheckboxPrimitive.Root
        data-slot="checkbox"
        render={children as React.ReactElement}
        {...props}
      />
    );
  }

  return (
    <CheckboxPrimitive.Root
      data-slot="checkbox"
      render={render}
      className={cn(
        "peer inline-flex size-4 shrink-0 items-center justify-center rounded-none border border-input bg-background shadow-xs outline-none transition-colors select-none focus-visible:border-ring focus-visible:ring-1 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 data-checked:bg-primary data-checked:border-primary data-checked:text-primary-foreground cursor-pointer",
        className
      )}
      {...props}
    >
      <CheckboxPrimitive.Indicator className="flex items-center justify-center text-current">
        <Check className="size-3.5" />
      </CheckboxPrimitive.Indicator>
    </CheckboxPrimitive.Root>
  );
}

export { Checkbox };
