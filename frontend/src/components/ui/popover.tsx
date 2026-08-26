"use client";

import * as React from "react";
import { Popover as PopoverPrimitive } from "@base-ui/react/popover";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

function Popover({ ...props }: PopoverPrimitive.Root.Props) {
  return <PopoverPrimitive.Root data-slot="popover" {...props} />;
}

function PopoverTrigger({
  asChild = false,
  children,
  render,
  nativeButton,
  ...props
}: PopoverPrimitive.Trigger.Props & { asChild?: boolean }) {
  const resolvedNativeButton =
    nativeButton !== undefined
      ? nativeButton
      : render !== undefined
      ? React.isValidElement(render) && render.type === "button"
      : true;

  if (asChild && React.isValidElement(children)) {
    return (
      <PopoverPrimitive.Trigger
        data-slot="popover-trigger"
        render={children as React.ReactElement}
        nativeButton={resolvedNativeButton}
        {...props}
      />
    );
  }
  return (
    <PopoverPrimitive.Trigger
      data-slot="popover-trigger"
      render={render}
      nativeButton={resolvedNativeButton}
      {...props}
    >
      {children}
    </PopoverPrimitive.Trigger>
  );
}

function PopoverPortal({ ...props }: PopoverPrimitive.Portal.Props) {
  return <PopoverPrimitive.Portal data-slot="popover-portal" {...props} />;
}

function PopoverClose({
  asChild = false,
  children,
  render,
  nativeButton,
  ...props
}: PopoverPrimitive.Close.Props & { asChild?: boolean }) {
  const resolvedNativeButton =
    nativeButton !== undefined
      ? nativeButton
      : render !== undefined
      ? React.isValidElement(render) && render.type === "button"
      : true;

  if (asChild && React.isValidElement(children)) {
    return (
      <PopoverPrimitive.Close
        data-slot="popover-close"
        render={children as React.ReactElement}
        nativeButton={resolvedNativeButton}
        {...props}
      />
    );
  }
  return (
    <PopoverPrimitive.Close
      data-slot="popover-close"
      render={render}
      nativeButton={resolvedNativeButton}
      {...props}
    >
      {children}
    </PopoverPrimitive.Close>
  );
}

function PopoverPopup({
  className,
  align = "center",
  side = "bottom",
  sideOffset = 4,
  alignOffset = 0,
  children,
  ...props
}: PopoverPrimitive.Popup.Props &
  Pick<
    PopoverPrimitive.Positioner.Props,
    "align" | "alignOffset" | "side" | "sideOffset"
  >) {
  return (
    <PopoverPrimitive.Portal>
      <PopoverPrimitive.Positioner
        className="isolate z-50 outline-none"
        align={align}
        side={side}
        sideOffset={sideOffset}
        alignOffset={alignOffset}
      >
        <PopoverPrimitive.Popup
          data-slot="popover-popup"
          className={cn(
            "z-50 w-72 rounded-none border border-border bg-popover p-4 text-popover-foreground shadow-md outline-none data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95 text-xs",
            className
          )}
          {...props}
        >
          {children}
        </PopoverPrimitive.Popup>
      </PopoverPrimitive.Positioner>
    </PopoverPrimitive.Portal>
  );
}

const PopoverContent = PopoverPopup;

function PopoverTitle({
  className,
  ...props
}: PopoverPrimitive.Title.Props) {
  return (
    <PopoverPrimitive.Title
      data-slot="popover-title"
      className={cn("text-xs font-semibold text-foreground", className)}
      {...props}
    />
  );
}

function PopoverDescription({
  className,
  ...props
}: PopoverPrimitive.Description.Props) {
  return (
    <PopoverPrimitive.Description
      data-slot="popover-description"
      className={cn("text-[11px] text-muted-foreground", className)}
      {...props}
    />
  );
}

export {
  Popover,
  PopoverTrigger,
  PopoverPortal,
  PopoverClose,
  PopoverPopup,
  PopoverContent,
  PopoverTitle,
  PopoverDescription,
};
