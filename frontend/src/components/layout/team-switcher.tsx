"use client";

import * as React from "react";
import { Zap } from "lucide-react";
import {
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar";

export function TeamSwitcher() {
  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <SidebarMenuButton
          size="lg"
          tooltip="NP-Next Platform"
          className="data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground select-none"
        >
          <div className="flex aspect-square size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-xs shrink-0">
            <Zap className="size-4" />
          </div>
          <div className="grid flex-1 text-left text-xs leading-tight group-data-[state=collapsed]:hidden overflow-hidden">
            <div className="flex items-center gap-1.5 min-w-0">
              <span className="truncate font-semibold text-sidebar-foreground">
                NP-Next Platform
              </span>
              <span className="inline-flex items-center rounded-full bg-primary/10 px-1.5 py-0.5 text-[9px] font-medium text-primary border border-primary/20 shrink-0">
                Production v1.0
              </span>
            </div>
            <span className="truncate text-[10px] text-muted-foreground">
              Newspage Automation
            </span>
          </div>
        </SidebarMenuButton>
      </SidebarMenuItem>
    </SidebarMenu>
  );
}
