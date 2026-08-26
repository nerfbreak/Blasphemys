"use client";

import React from "react";
import { TeamSwitcher } from "@/components/layout/team-switcher";
import { NavUser } from "@/components/layout/nav-user";
import { NavGroup } from "@/components/layout/nav-group";
import type { NavLink } from "@/components/layout/types";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarRail,
} from "@/components/ui/sidebar";
import {
  LayoutDashboard,
  Boxes,
  FileSpreadsheet,
  Percent,
  ArrowLeftRight,
  Sparkles,
  PackageOpen,
  Store,
  Cpu,
  PlaySquare,
  Binary,
  Calculator,
  Users,
  ShieldAlert,
  Settings,
} from "lucide-react";

export const workflowRoutes: NavLink[] = [
  { title: "Dashboard", url: "/dashboard", icon: LayoutDashboard },
  { title: "Inventory Adjustment", url: "/inventory-adjustment", icon: Boxes },
  { title: "Sales Extraction", url: "/sales-extraction", icon: FileSpreadsheet },
  { title: "Promotion Comparison", url: "/promotion-comparison", icon: Percent },
  { title: "Stock Mutation", url: "/stock-mutation", icon: ArrowLeftRight },
  { title: "Clearance Stock", url: "/clearance-stock", icon: Sparkles },
  { title: "Initial Stock", url: "/initial-stock", icon: PackageOpen },
];

export const operationRoutes: NavLink[] = [
  { title: "Distributors", url: "/distributors", icon: Store },
  { title: "Worker Fleet", url: "/workers", icon: Cpu },
  { title: "Automation Runs", url: "/runs", icon: PlaySquare },
];

export const systemRoutes: NavLink[] = [
  {
    title: "Rules & Multipliers",
    url: "#",
    icon: Binary,
    items: [
      { title: "SKU Rules", url: "/rules/sku-formatting", icon: Binary },
      { title: "Multiplier Rules", url: "/rules/multipliers", icon: Calculator },
    ],
  },
  { title: "Users", url: "/users", icon: Users },
  { title: "Audit Logs", url: "/audit-logs", icon: ShieldAlert },
  { title: "Settings", url: "/settings", icon: Settings },
];

export function AppSidebar() {
  return (
    <Sidebar variant="inset" collapsible="icon">
      <SidebarHeader>
        <TeamSwitcher />
      </SidebarHeader>

      <SidebarContent>
        <NavGroup title="Workflows" items={workflowRoutes} />
        <NavGroup title="Fleet & Operations" items={operationRoutes} />
        <NavGroup title="System & Rules" items={systemRoutes} />
      </SidebarContent>

      <SidebarFooter>
        <NavUser />
      </SidebarFooter>

      <SidebarRail />
    </Sidebar>
  );
}

