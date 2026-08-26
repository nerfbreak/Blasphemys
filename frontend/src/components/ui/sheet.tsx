"use client";

import * as React from "react";
import { Drawer as DrawerPrimitive } from "@base-ui/react/drawer";
import { cva, type VariantProps } from "class-variance-authority";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

function Sheet({ ...props }: DrawerPrimitive.Root.Props) {
  return <DrawerPrimitive.Root data-slot="sheet" {...props} />;
}

function SheetTrigger({
  asChild = false,
  children,
  render,
  nativeButton,
  ...props
}: DrawerPrimitive.Trigger.Props & { asChild?: boolean }) {
  const resolvedNativeButton =
    nativeButton !== undefined
      ? nativeButton
      : render !== undefined
      ? React.isValidElement(render) && render.type === "button"
      : true;

  if (asChild && React.isValidElement(children)) {
    return (
      <DrawerPrimitive.Trigger
        data-slot="sheet-trigger"
        render={children as React.ReactElement}
        nativeButton={resolvedNativeButton}
        {...props}
      />
    );
  }
  return (
    <DrawerPrimitive.Trigger
      data-slot="sheet-trigger"
      render={render}
      nativeButton={resolvedNativeButton}
      {...props}
    >
      {children}
    </DrawerPrimitive.Trigger>
  );
}

function SheetClose({
  asChild = false,
  children,
  render,
  nativeButton,
  ...props
}: DrawerPrimitive.Close.Props & { asChild?: boolean }) {
  const resolvedNativeButton =
    nativeButton !== undefined
      ? nativeButton
      : render !== undefined
      ? React.isValidElement(render) && render.type === "button"
      : true;

  if (asChild && React.isValidElement(children)) {
    return (
      <DrawerPrimitive.Close
        data-slot="sheet-close"
        render={children as React.ReactElement}
        nativeButton={resolvedNativeButton}
        {...props}
      />
    );
  }
  return (
    <DrawerPrimitive.Close
      data-slot="sheet-close"
      render={render}
      nativeButton={resolvedNativeButton}
      {...props}
    >
      {children}
    </DrawerPrimitive.Close>
  );
}

function SheetPortal({ ...props }: DrawerPrimitive.Portal.Props) {
  return <DrawerPrimitive.Portal data-slot="sheet-portal" {...props} />;
}

function SheetBackdrop({
  className,
  ...props
}: DrawerPrimitive.Backdrop.Props) {
  return (
    <DrawerPrimitive.Backdrop
      data-slot="sheet-backdrop"
      className={cn(
        "fixed inset-0 z-50 bg-black/60 backdrop-blur-xs transition-opacity data-open:animate-in data-open:fade-in-0 data-closed:animate-out data-closed:fade-out-0",
        className
      )}
      {...props}
    />
  );
}

const SheetOverlay = SheetBackdrop;

const sheetVariants = cva(
  "fixed z-50 gap-4 bg-background p-6 shadow-xl transition ease-in-out data-closed:duration-200 data-open:duration-300 data-open:animate-in data-closed:animate-out outline-none",
  {
    variants: {
      side: {
        top: "inset-x-0 top-0 border-b data-closed:slide-out-to-top data-open:slide-in-from-top",
        bottom:
          "inset-x-0 bottom-0 border-t data-closed:slide-out-to-bottom data-open:slide-in-from-bottom",
        left: "inset-y-0 left-0 h-full w-3/4 border-r data-closed:slide-out-to-left data-open:slide-in-from-left sm:max-w-sm",
        right:
          "inset-y-0 right-0 h-full w-3/4 border-l data-closed:slide-out-to-right data-open:slide-in-from-right sm:max-w-sm",
      },
    },
    defaultVariants: {
      side: "right",
    },
  }
);

interface SheetPopupProps
  extends DrawerPrimitive.Popup.Props,
    VariantProps<typeof sheetVariants> {}

function SheetPopup({
  side = "right",
  className,
  children,
  ...props
}: SheetPopupProps) {
  return (
    <SheetPortal>
      <SheetBackdrop />
      <DrawerPrimitive.Popup
        data-slot="sheet-popup"
        className={cn(sheetVariants({ side }), className)}
        {...props}
      >
        <DrawerPrimitive.Close
          data-slot="sheet-close-btn"
          className="absolute right-4 top-4 rounded-none opacity-70 transition-opacity hover:opacity-100 focus:outline-none focus:ring-1 focus:ring-ring disabled:pointer-events-none cursor-pointer"
        >
          <X className="h-4 w-4" />
          <span className="sr-only">Close</span>
        </DrawerPrimitive.Close>
        {children}
      </DrawerPrimitive.Popup>
    </SheetPortal>
  );
}

const SheetContent = SheetPopup;

function SheetHeader({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      data-slot="sheet-header"
      className={cn("flex flex-col gap-1.5 text-center sm:text-left", className)}
      {...props}
    />
  );
}

function SheetFooter({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      data-slot="sheet-footer"
      className={cn(
        "flex flex-col-reverse sm:flex-row sm:justify-end sm:gap-2",
        className
      )}
      {...props}
    />
  );
}

function SheetTitle({
  className,
  ...props
}: DrawerPrimitive.Title.Props) {
  return (
    <DrawerPrimitive.Title
      data-slot="sheet-title"
      className={cn("text-base font-semibold text-foreground", className)}
      {...props}
    />
  );
}

function SheetDescription({
  className,
  ...props
}: DrawerPrimitive.Description.Props) {
  return (
    <DrawerPrimitive.Description
      data-slot="sheet-description"
      className={cn("text-xs text-muted-foreground", className)}
      {...props}
    />
  );
}

function SheetPanel({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="sheet-panel"
      className={cn("py-4", className)}
      {...props}
    />
  );
}

export {
  Sheet,
  SheetPortal,
  SheetBackdrop,
  SheetOverlay,
  SheetTrigger,
  SheetClose,
  SheetPopup,
  SheetContent,
  SheetHeader,
  SheetFooter,
  SheetTitle,
  SheetDescription,
  SheetPanel,
};
