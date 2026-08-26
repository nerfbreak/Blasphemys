"use client";

import * as React from "react";
import { Tooltip as TooltipPrimitive } from "@base-ui/react/tooltip";
import { cn } from "@/lib/utils";

export interface TooltipProviderProps extends TooltipPrimitive.Provider.Props {
  delayDuration?: number;
}

function TooltipProvider({
  children,
  delayDuration,
  delay,
  closeDelay = 100,
  ...props
}: TooltipProviderProps) {
  const resolvedDelay = delayDuration !== undefined ? delayDuration : delay !== undefined ? delay : 200;

  return (
    <TooltipPrimitive.Provider delay={resolvedDelay} closeDelay={closeDelay} {...props}>
      {children}
    </TooltipPrimitive.Provider>
  );
}

function Tooltip({ ...props }: TooltipPrimitive.Root.Props) {
  return <TooltipPrimitive.Root data-slot="tooltip" {...props} />;
}

function TooltipTrigger({
  asChild = false,
  children,
  render,
  ...props
}: TooltipPrimitive.Trigger.Props & { asChild?: boolean }) {
  if (asChild && React.isValidElement(children)) {
    return (
      <TooltipPrimitive.Trigger
        data-slot="tooltip-trigger"
        render={children as React.ReactElement}
        {...props}
      />
    );
  }
  return (
    <TooltipPrimitive.Trigger
      data-slot="tooltip-trigger"
      render={render}
      {...props}
    >
      {children}
    </TooltipPrimitive.Trigger>
  );
}

function TooltipPopup({
  className,
  side = "top",
  sideOffset = 4,
  align = "center",
  alignOffset = 0,
  children,
  ...props
}: TooltipPrimitive.Popup.Props &
  Pick<
    TooltipPrimitive.Positioner.Props,
    "align" | "alignOffset" | "side" | "sideOffset"
  >) {
  return (
    <TooltipPrimitive.Portal>
      <TooltipPrimitive.Positioner
        className="isolate z-50 outline-none"
        align={align}
        side={side}
        sideOffset={sideOffset}
        alignOffset={alignOffset}
      >
        <TooltipPrimitive.Popup
          data-slot="tooltip-popup"
          className={cn(
            "z-50 overflow-hidden rounded-none bg-primary px-2 py-1 text-[11px] font-mono text-primary-foreground shadow-xs animate-in fade-in-0 zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95",
            className
          )}
          {...props}
        >
          {children}
        </TooltipPrimitive.Popup>
      </TooltipPrimitive.Positioner>
    </TooltipPrimitive.Portal>
  );
}

const TooltipContent = TooltipPopup;

export {
  Tooltip,
  TooltipProvider,
  TooltipTrigger,
  TooltipPopup,
  TooltipContent,
};
