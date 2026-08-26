"use client";

import * as React from "react";
import Link from "next/link";
import { useAuth } from "@/lib/auth-context";
import {
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  useSidebar,
} from "@/components/ui/sidebar";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import {
  ChevronsUpDown,
  Settings,
  Cpu,
  ShieldAlert,
  LogOut,
  Sparkles,
} from "lucide-react";

export function NavUser() {
  const { user, logout } = useAuth();
  const { isMobile } = useSidebar();

  const isSuperuser = user?.role === "SUPERUSER";

  const getInitials = (name?: string, email?: string) => {
    if (name && name.trim().length > 0) {
      const parts = name.trim().split(" ");
      if (parts.length >= 2) {
        return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
      }
      return name.slice(0, 2).toUpperCase();
    }
    if (email && email.trim().length > 0) {
      return email.slice(0, 2).toUpperCase();
    }
    return "OP";
  };

  const displayName = user?.full_name || user?.email?.split("@")[0] || "Operator";
  const displayEmail = user?.email || "operator@npnext.local";
  const role = user?.role || "OPERATOR";
  const initials = getInitials(user?.full_name, user?.email);

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <SidebarMenuButton
                size="lg"
                className="data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground select-none"
                nativeButton={true}
              />
            }
          >
            <Avatar className="size-8 rounded-lg">
              <AvatarFallback className="rounded-lg bg-primary/10 text-primary font-medium text-xs">
                {initials}
              </AvatarFallback>
            </Avatar>
            <div className="grid flex-1 text-left text-xs leading-tight group-data-[state=collapsed]:hidden overflow-hidden">
              <div className="flex items-center gap-1.5 min-w-0">
                <span className="truncate font-semibold text-sidebar-foreground">
                  {displayName}
                </span>
                <Badge
                  variant={isSuperuser ? "default" : "secondary"}
                  className="text-[9px] px-1 py-0 h-3.5 font-mono uppercase shrink-0"
                >
                  {role}
                </Badge>
              </div>
              <span className="truncate text-[10px] text-muted-foreground">
                {displayEmail}
              </span>
            </div>
            <ChevronsUpDown className="ml-auto size-4 group-data-[state=collapsed]:hidden text-muted-foreground" />
          </DropdownMenuTrigger>

          <DropdownMenuContent
            className="w-[--radix-dropdown-menu-trigger-width] min-w-56 rounded-lg"
            side={isMobile ? "bottom" : "right"}
            align="end"
            sideOffset={4}
          >
            <DropdownMenuLabel className="p-0 font-normal">
              <div className="flex items-center gap-2 px-2 py-1.5 text-left text-xs">
                <Avatar className="size-8 rounded-lg">
                  <AvatarFallback className="rounded-lg bg-primary/10 text-primary font-medium text-xs">
                    {initials}
                  </AvatarFallback>
                </Avatar>
                <div className="grid flex-1 text-left text-xs leading-tight overflow-hidden">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className="truncate font-semibold text-foreground">
                      {displayName}
                    </span>
                    <Badge
                      variant={isSuperuser ? "default" : "secondary"}
                      className="text-[9px] px-1 py-0 h-3.5 font-mono uppercase shrink-0"
                    >
                      {role}
                    </Badge>
                  </div>
                  <span className="truncate text-[10px] text-muted-foreground">
                    {displayEmail}
                  </span>
                </div>
              </div>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />

            <DropdownMenuGroup>
              <DropdownMenuItem render={<Link href="/settings" />}>
                <Settings className="size-4 mr-2" />
                <span>Account & Settings</span>
              </DropdownMenuItem>
              <DropdownMenuItem render={<Link href="/workers" />}>
                <Cpu className="size-4 mr-2" />
                <span>Worker Fleet</span>
              </DropdownMenuItem>
              {isSuperuser && (
                <DropdownMenuItem render={<Link href="/audit-logs" />}>
                  <ShieldAlert className="size-4 mr-2" />
                  <span>Audit Logs</span>
                </DropdownMenuItem>
              )}
            </DropdownMenuGroup>

            <DropdownMenuSeparator />
            <DropdownMenuItem
              variant="destructive"
              onClick={logout}
              className="cursor-pointer"
            >
              <LogOut className="size-4 mr-2" />
              <span>Log out</span>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarMenuItem>
    </SidebarMenu>
  );
}
