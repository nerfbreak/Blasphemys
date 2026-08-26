"use client";

import * as React from "react";
import { Toggle as TogglePrimitive } from "@base-ui/react/toggle";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const toggleVariants = cva(
  "inline-flex items-center justify-center rounded-none text-xs font-medium transition-colors outline-none select-none hover:bg-muted hover:text-muted-foreground focus-visible:border-ring focus-visible:ring-1 focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-50 data-pressed:bg-accent data-pressed:text-accent-foreground cursor-pointer",
  {
    variants: {
      variant: {
        default: "bg-transparent",
        outline:
          "border border-input bg-transparent shadow-xs hover:bg-accent hover:text-accent-foreground",
      },
      size: {
        default: "h-8 px-2.5",
        sm: "h-7 px-2 text-[11px]",
        lg: "h-9 px-3 text-sm",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);

export interface ToggleProps
  extends TogglePrimitive.Props,
    VariantProps<typeof toggleVariants> {
  asChild?: boolean;
}

function Toggle({
  className,
  variant,
  size,
  asChild = false,
  children,
  render,
  nativeButton,
  ...props
}: ToggleProps) {
  const resolvedNativeButton =
    nativeButton !== undefined
      ? nativeButton
      : render !== undefined
      ? React.isValidElement(render) && render.type === "button"
      : true;

  if (asChild && React.isValidElement(children)) {
    return (
      <TogglePrimitive
        data-slot="toggle"
        render={children as React.ReactElement}
        nativeButton={resolvedNativeButton}
        className={cn(toggleVariants({ variant, size, className }))}
        {...props}
      />
    );
  }

  return (
    <TogglePrimitive
      data-slot="toggle"
      render={render}
      nativeButton={resolvedNativeButton}
      className={cn(toggleVariants({ variant, size, className }))}
      {...props}
    >
      {children}
    </TogglePrimitive>
  );
}

export { Toggle, toggleVariants };
