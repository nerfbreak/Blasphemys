"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Collapsible as BaseCollapsible } from "@base-ui/react/collapsible";
import { ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  SidebarGroup,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  useSidebar,
} from "@/components/ui/sidebar";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import { Badge } from "@/components/ui/badge";
import type { NavLink, NavGroupSection } from "./types";

interface NavGroupProps {
  title?: string;
  items: NavLink[];
  className?: string;
}

export function NavGroup({ title, items, className }: NavGroupProps) {
  const pathname = usePathname();
  const { state, isMobile } = useSidebar();
  const isCollapsed = state === "collapsed" && !isMobile;

  const isLinkActive = React.useCallback(
    (item: NavLink): boolean => {
      if (!item.url || item.url === "#") {
        return Boolean(item.items?.some((sub) => isLinkActive(sub)));
      }
      if (item.url === "/dashboard") {
        return pathname === "/dashboard" || pathname === "/";
      }
      if (pathname === item.url) return true;
      if (pathname.startsWith(`${item.url}/`)) return true;
      if (item.items?.some((sub) => isLinkActive(sub))) return true;
      return false;
    },
    [pathname]
  );

  return (
    <SidebarGroup className={className}>
      {title && <SidebarGroupLabel>{title}</SidebarGroupLabel>}
      <SidebarMenu>
        {items.map((item) => (
          <NavItemRow
            key={item.title + (item.url || "")}
            item={item}
            isCollapsed={isCollapsed}
            isLinkActive={isLinkActive}
            pathname={pathname}
          />
        ))}
      </SidebarMenu>
    </SidebarGroup>
  );
}

interface NavItemRowProps {
  item: NavLink;
  isCollapsed: boolean;
  isLinkActive: (item: NavLink) => boolean;
  pathname: string;
}

function NavItemRow({
  item,
  isCollapsed,
  isLinkActive,
  pathname,
}: NavItemRowProps) {
  const Icon = item.icon;
  const hasSubItems = Boolean(item.items && item.items.length > 0);
  const active = isLinkActive(item);

  // When collapsed and has sub items or collapsed link, show popup/dropdown menu
  if (isCollapsed) {
    if (hasSubItems) {
      return (
        <SidebarMenuItem>
          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <SidebarMenuButton
                  isActive={active}
                  tooltip={item.title}
                  nativeButton={true}
                />
              }
            >
              {Icon && <Icon className="size-4 shrink-0" />}
              <span className="sr-only">{item.title}</span>
            </DropdownMenuTrigger>
            <DropdownMenuContent side="right" align="start" className="min-w-44">
              <DropdownMenuLabel className="flex items-center justify-between">
                <span>{item.title}</span>
                {item.badge && (
                  <Badge variant="secondary" className="ml-auto text-[10px] px-1.5 py-0 h-4">
                    {item.badge}
                  </Badge>
                )}
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              {item.items?.map((sub) => {
                const subActive =
                  pathname === sub.url ||
                  (sub.url !== "/" &&
                    sub.url !== "/dashboard" &&
                    pathname.startsWith(`${sub.url}/`));
                const SubIcon = sub.icon;
                return (
                  <DropdownMenuItem
                    key={sub.title + sub.url}
                    render={<Link href={sub.url} />}
                    className={cn(subActive && "bg-accent text-accent-foreground font-medium")}
                  >
                    {SubIcon && <SubIcon className="size-3.5 shrink-0 mr-1.5" />}
                    <span>{sub.title}</span>
                    {sub.badge && (
                      <Badge
                        variant="secondary"
                        className="ml-auto text-[10px] px-1.5 py-0 h-4"
                      >
                        {sub.badge}
                      </Badge>
                    )}
                  </DropdownMenuItem>
                );
              })}
            </DropdownMenuContent>
          </DropdownMenu>
        </SidebarMenuItem>
      );
    }

    return (
      <SidebarMenuItem>
        <SidebarMenuButton
          isActive={active}
          tooltip={item.title}
          render={<Link href={item.url} />}
          nativeButton={false}
        >
          {Icon && <Icon className="size-4 shrink-0" />}
          <span className="sr-only">{item.title}</span>
        </SidebarMenuButton>
      </SidebarMenuItem>
    );
  }

  // Expanded with sub-items
  if (hasSubItems) {
    return (
      <BaseCollapsible.Root defaultOpen={active} className="group/collapsible">
        <SidebarMenuItem>
          <BaseCollapsible.Trigger
            render={
              <SidebarMenuButton
                isActive={active}
                nativeButton={true}
                className="w-full justify-between"
              />
            }
          >
            <div className="flex items-center gap-2.5 min-w-0">
              {Icon && <Icon className="size-4 shrink-0" />}
              <span className="truncate">{item.title}</span>
            </div>
            <div className="flex items-center gap-1.5 shrink-0 ml-auto">
              {item.badge && (
                <Badge
                  variant="secondary"
                  className="text-[10px] px-1.5 py-0 h-4 font-normal"
                >
                  {item.badge}
                </Badge>
              )}
              <ChevronRight className="size-3.5 transition-transform duration-200 group-data-[panel-open]/collapsible:rotate-90 text-muted-foreground" />
            </div>
          </BaseCollapsible.Trigger>

          <BaseCollapsible.Panel className="overflow-hidden data-[ending-style]:h-0 data-[starting-style]:h-0 transition-[height] duration-200 ease-out">
            <ul className="ml-5 mt-1 flex flex-col gap-0.5 border-l border-sidebar-border pl-2">
              {item.items?.map((sub) => {
                const subActive =
                  pathname === sub.url ||
                  (sub.url !== "/" &&
                    sub.url !== "/dashboard" &&
                    pathname.startsWith(`${sub.url}/`));
                const SubIcon = sub.icon;

                return (
                  <li key={sub.title + sub.url} className="list-none">
                    <SidebarMenuButton
                      size="sm"
                      isActive={subActive}
                      render={<Link href={sub.url} />}
                      nativeButton={false}
                      className={cn(
                        "h-7 text-xs font-normal text-sidebar-foreground/80 hover:text-sidebar-foreground",
                        subActive && "font-medium text-sidebar-accent-foreground"
                      )}
                    >
                      {SubIcon && <SubIcon className="size-3 shrink-0 mr-1.5" />}
                      <span className="truncate">{sub.title}</span>
                      {sub.badge && (
                        <Badge
                          variant="secondary"
                          className="ml-auto text-[9px] px-1 py-0 h-3.5 font-normal"
                        >
                          {sub.badge}
                        </Badge>
                      )}
                    </SidebarMenuButton>
                  </li>
                );
              })}
            </ul>
          </BaseCollapsible.Panel>
        </SidebarMenuItem>
      </BaseCollapsible.Root>
    );
  }

  // Expanded single link
  return (
    <SidebarMenuItem>
      <SidebarMenuButton
        isActive={active}
        render={<Link href={item.url} />}
        nativeButton={false}
      >
        {Icon && <Icon className="size-4 shrink-0" />}
        <span className="truncate">{item.title}</span>
        {item.badge && (
          <Badge
            variant="secondary"
            className="ml-auto text-[10px] px-1.5 py-0 h-4 font-normal"
          >
            {item.badge}
          </Badge>
        )}
      </SidebarMenuButton>
    </SidebarMenuItem>
  );
}
