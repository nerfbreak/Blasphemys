"use client";

import * as React from "react";
import { Tabs as TabsPrimitive } from "@base-ui/react/tabs";
import { cn } from "@/lib/utils";

function Tabs({
  className,
  ...props
}: TabsPrimitive.Root.Props) {
  return (
    <TabsPrimitive.Root
      data-slot="tabs"
      className={cn("flex flex-col gap-2", className)}
      {...props}
    />
  );
}

interface TabsListProps extends TabsPrimitive.List.Props {
  variant?: "default" | "underline";
}

function TabsList({
  className,
  variant = "default",
  ...props
}: TabsListProps) {
  return (
    <TabsPrimitive.List
      data-slot="tabs-list"
      data-variant={variant}
      className={cn(
        "relative flex items-center select-none",
        variant === "default" &&
          "inline-flex h-8 items-center justify-start rounded-none bg-muted/60 p-0.5 text-muted-foreground border border-border/40 w-fit",
        variant === "underline" &&
          "flex h-9 border-b border-border gap-4 bg-transparent p-0",
        className
      )}
      {...props}
    />
  );
}

function TabsTab({
  className,
  asChild = false,
  children,
  render,
  nativeButton,
  ...props
}: TabsPrimitive.Tab.Props & { asChild?: boolean }) {
  const resolvedNativeButton =
    nativeButton !== undefined
      ? nativeButton
      : render !== undefined
      ? React.isValidElement(render) && render.type === "button"
      : true;

  if (asChild && React.isValidElement(children)) {
    return (
      <TabsPrimitive.Tab
        data-slot="tabs-tab"
        render={children as React.ReactElement}
        nativeButton={resolvedNativeButton}
        {...props}
      />
    );
  }
  return (
    <TabsPrimitive.Tab
      data-slot="tabs-tab"
      render={render}
      nativeButton={resolvedNativeButton}
      className={cn(
        "inline-flex cursor-pointer items-center justify-center whitespace-nowrap px-3 py-1 text-xs font-medium outline-none transition-all disabled:pointer-events-none disabled:opacity-50",
        "data-selected:bg-background data-selected:text-foreground data-selected:shadow-xs data-selected:font-semibold",
        "group-data-[variant=underline]/tabs-list:data-selected:border-b-2 group-data-[variant=underline]/tabs-list:data-selected:border-primary group-data-[variant=underline]/tabs-list:rounded-none group-data-[variant=underline]/tabs-list:data-selected:bg-transparent",
        className
      )}
      {...props}
    >
      {children}
    </TabsPrimitive.Tab>
  );
}

const TabsTrigger = TabsTab;

function TabsPanel({
  className,
  ...props
}: TabsPrimitive.Panel.Props) {
  return (
    <TabsPrimitive.Panel
      data-slot="tabs-panel"
      className={cn(
        "mt-2 outline-none focus-visible:ring-1 focus-visible:ring-ring",
        className
      )}
      {...props}
    />
  );
}

const TabsContent = TabsPanel;

export { Tabs, TabsList, TabsTab, TabsTrigger, TabsPanel, TabsContent };
