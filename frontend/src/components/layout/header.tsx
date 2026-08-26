"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import { ModeToggle } from "@/components/ui/mode-toggle";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { SidebarTrigger } from "@/components/ui/sidebar";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { LogOut, Wifi, WifiOff } from "lucide-react";
import { SearchTrigger, CommandMenu } from "@/components/layout/command-menu";

interface HeaderProps {
  sseConnected?: boolean | "connecting";
}

interface BreadcrumbSegment {
  label: string;
  href?: string;
  isLast: boolean;
}

const ROUTE_SECTION_MAP: Record<string, { section: string; title: string }> = {
  "/dashboard": { section: "", title: "Dashboard" },
  "/inventory-adjustment": { section: "Workflows", title: "Inventory Adjustment" },
  "/sales-extraction": { section: "Workflows", title: "Sales Extraction" },
  "/promotion-comparison": { section: "Workflows", title: "Promotion Comparison" },
  "/stock-mutation": { section: "Workflows", title: "Stock Mutation" },
  "/clearance-stock": { section: "Workflows", title: "Clearance Stock" },
  "/initial-stock": { section: "Workflows", title: "Initial Stock" },
  "/distributors": { section: "Operations", title: "Distributors" },
  "/workers": { section: "Operations", title: "Worker Fleet" },
  "/runs": { section: "Operations", title: "Automation Runs" },
  "/rules/sku-formatting": { section: "Rules & Config", title: "SKU Rules" },
  "/rules/multipliers": { section: "Rules & Config", title: "Multiplier Rules" },
  "/users": { section: "System", title: "Users" },
  "/audit-logs": { section: "System", title: "Audit Logs" },
  "/settings": { section: "System", title: "Settings" },
};

function formatSegmentTitle(segment: string): string {
  return segment
    .replace(/^\[(.+)\]$/, "$1")
    .split("-")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}

function getBreadcrumbs(pathname: string): BreadcrumbSegment[] {
  if (!pathname || pathname === "/" || pathname === "/dashboard") {
    return [{ label: "Dashboard", href: "/dashboard", isLast: true }];
  }

  // Check direct mapped routes
  const mapped = ROUTE_SECTION_MAP[pathname];
  if (mapped) {
    const items: BreadcrumbSegment[] = [];
    if (mapped.section) {
      items.push({ label: mapped.section, isLast: false });
    }
    items.push({ label: mapped.title, href: pathname, isLast: true });
    return items;
  }

  // Dynamic nested routes like /distributors/new, /distributors/[id], /runs/[id], etc.
  const rawSegments = pathname.split("/").filter(Boolean);
  const items: BreadcrumbSegment[] = [];
  let currentPath = "";

  for (let i = 0; i < rawSegments.length; i++) {
    const seg = rawSegments[i];
    currentPath += `/${seg}`;
    const isLast = i === rawSegments.length - 1;

    // Check if matching known base route
    if (i === 0) {
      const baseMap = ROUTE_SECTION_MAP[`/${seg}`];
      if (baseMap?.section) {
        items.push({ label: baseMap.section, isLast: false });
      }
      items.push({
        label: baseMap?.title || formatSegmentTitle(seg),
        href: isLast ? undefined : currentPath,
        isLast,
      });
    } else {
      let label = formatSegmentTitle(seg);
      if (seg === "new") label = "New Distributor";
      else if (seg === "edit") label = "Edit";
      else if (seg === "sku-formatting") label = "SKU Rules";
      else if (seg === "multipliers") label = "Multiplier Rules";

      items.push({
        label,
        href: isLast ? undefined : currentPath,
        isLast,
      });
    }
  }

  return items;
}

export function Header({ sseConnected = true }: HeaderProps) {
  const { user, logout } = useAuth();
  const pathname = usePathname();
  const [commandOpen, setCommandOpen] = React.useState(false);

  const breadcrumbs = React.useMemo(() => getBreadcrumbs(pathname), [pathname]);

  const sseStatus =
    sseConnected === true
      ? "connected"
      : sseConnected === "connecting"
      ? "connecting"
      : "offline";

  return (
    <>
      <header className="sticky top-0 z-40 flex h-14 shrink-0 items-center gap-2 border-b bg-background/95 px-4 backdrop-blur-md supports-backdrop-filter:bg-background/60">
        {/* Left Side: Sidebar Trigger + Separator + Dynamic Breadcrumbs */}
        <div className="flex items-center gap-2 min-w-0">
          <SidebarTrigger
            variant="outline"
            size="icon-sm"
            className="size-8 cursor-pointer"
          />
          <Separator orientation="vertical" className="h-4" />
          <Breadcrumb className="hidden sm:block">
            <BreadcrumbList>
              {breadcrumbs.map((crumb, idx) => (
                <React.Fragment key={`${crumb.label}-${idx}`}>
                  {idx > 0 && <BreadcrumbSeparator />}
                  <BreadcrumbItem>
                    {crumb.isLast || !crumb.href ? (
                      <BreadcrumbPage className="font-medium text-foreground">
                        {crumb.label}
                      </BreadcrumbPage>
                    ) : (
                      <BreadcrumbLink render={<Link href={crumb.href} />}>
                        {crumb.label}
                      </BreadcrumbLink>
                    )}
                  </BreadcrumbItem>
                </React.Fragment>
              ))}
            </BreadcrumbList>
          </Breadcrumb>
        </div>

        {/* Right Side: Global Search + SSE Indicator + Theme Toggle + User Info + Logout */}
        <div className="flex items-center gap-2 ms-auto">
          <SearchTrigger onClick={() => setCommandOpen(true)} />

          {/* SSE Live Status Indicator Pill */}
          <Badge
            variant="outline"
            className={`hidden xs:flex items-center gap-1.5 px-2.5 py-0.5 text-[11px] font-medium transition-colors ${
              sseStatus === "connected"
                ? "border-emerald-500/30 text-emerald-500 bg-emerald-500/10"
                : sseStatus === "connecting"
                ? "border-amber-500/30 text-amber-500 bg-amber-500/10"
                : "border-border text-muted-foreground bg-muted/40"
            }`}
            title={`SSE Connection: ${sseStatus.toUpperCase()}`}
          >
            <span
              className={`size-1.5 rounded-full ${
                sseStatus === "connected"
                  ? "bg-emerald-500 animate-pulse"
                  : sseStatus === "connecting"
                  ? "bg-amber-500 animate-ping"
                  : "bg-muted-foreground"
              }`}
            />
            <span className="hidden md:inline font-mono tracking-tight text-[10px]">
              {sseStatus === "connected"
                ? "SSE LIVE"
                : sseStatus === "connecting"
                ? "CONNECTING"
                : "OFFLINE"}
            </span>
            {sseStatus === "connected" ? (
              <Wifi className="size-3 md:hidden text-emerald-500" />
            ) : (
              <WifiOff className="size-3 md:hidden text-muted-foreground" />
            )}
          </Badge>

          <ModeToggle />

          <div className="hidden lg:flex items-center gap-2 pl-2 border-l border-border text-xs">
            <span className="text-muted-foreground font-mono truncate max-w-[130px]" title={user?.email}>
              {user?.email || "Operator"}
            </span>
            <Badge variant="secondary" className="text-[10px] font-mono uppercase px-1.5 py-0 h-4">
              {user?.role || "OPERATOR"}
            </Badge>
          </div>

          <Button
            variant="ghost"
            size="icon-sm"
            onClick={logout}
            title="Logout"
            className="size-8 text-muted-foreground hover:text-destructive cursor-pointer"
          >
            <LogOut className="size-4" />
            <span className="sr-only">Logout</span>
          </Button>
        </div>
      </header>
      <CommandMenu open={commandOpen} onOpenChange={setCommandOpen} />
    </>
  );
}

