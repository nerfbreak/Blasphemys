"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import { Dialog as DialogPrimitive } from "@base-ui/react/dialog";
import { Dialog, DialogPortal, DialogBackdrop } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import {
  Search,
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
  Sun,
  Moon,
  Laptop,
  Command,
  ArrowRight,
  CornerDownLeft,
} from "lucide-react";

export interface CommandItem {
  id: string;
  title: string;
  category: "Workflows" | "Operations" | "Rules & Config" | "Theme";
  icon: React.ComponentType<{ className?: string }>;
  description?: string;
  href?: string;
  action?: () => void;
  keywords?: string[];
  badge?: string;
}

const COMMAND_ITEMS: CommandItem[] = [
  // Workflows
  {
    id: "wf-inventory-adjustment",
    title: "Inventory Adjustment",
    category: "Workflows",
    icon: Boxes,
    description: "Compare stock Excel with INVT_MASTER and execute mismatches",
    href: "/inventory-adjustment",
    keywords: ["stock", "mismatch", "excel", "invt_master", "selisih"],
  },
  {
    id: "wf-sales-extraction",
    title: "Sales Extraction",
    category: "Workflows",
    icon: FileSpreadsheet,
    description: "Extract daily & monthly sales transactions per distributor",
    href: "/sales-extraction",
    keywords: ["sales", "extract", "penjualan", "transactions"],
  },
  {
    id: "wf-promotion-comparison",
    title: "Promotion Comparison",
    category: "Workflows",
    icon: Percent,
    description: "Audit promotion claims and distributor discount schemes",
    href: "/promotion-comparison",
    keywords: ["promo", "discount", "diskon", "klaim"],
  },
  {
    id: "wf-stock-mutation",
    title: "Stock Mutation",
    category: "Workflows",
    icon: ArrowLeftRight,
    description: "Track inventory movement between warehouses and locations",
    href: "/stock-mutation",
    keywords: ["mutation", "transfer", "mutasi", "gudang", "warehouse"],
  },
  {
    id: "wf-clearance-stock",
    title: "Clearance Stock",
    category: "Workflows",
    icon: Sparkles,
    description: "Process write-offs and near-expiry stock items",
    href: "/clearance-stock",
    keywords: ["clearance", "pemusnahan", "expiry", "damage"],
  },
  {
    id: "wf-initial-stock",
    title: "Initial Stock",
    category: "Workflows",
    icon: PackageOpen,
    description: "Initialize warehouse opening balances for new distributors",
    href: "/initial-stock",
    keywords: ["initial", "opening", "saldo awal", "setup"],
  },

  // Operations
  {
    id: "op-dashboard",
    title: "Dashboard",
    category: "Operations",
    icon: LayoutDashboard,
    description: "Live operational telemetry, worker status, and workflow stats",
    href: "/dashboard",
    keywords: ["home", "stats", "telemetry", "metrics", "runs"],
  },
  {
    id: "op-distributors",
    title: "Distributors",
    category: "Operations",
    icon: Store,
    description: "Manage 95+ data-driven distributor credentials & parsers",
    href: "/distributors",
    keywords: ["distributor", "credentials", "parser", "warehouse", "depo"],
  },
  {
    id: "op-workers",
    title: "Worker Fleet",
    category: "Operations",
    icon: Cpu,
    description: "Monitor ARQ background workers, heartbeat, and execution load",
    href: "/workers",
    keywords: ["worker", "fleet", "arq", "redis", "heartbeat", "celery-none"],
  },
  {
    id: "op-runs",
    title: "Automation Runs",
    category: "Operations",
    icon: PlaySquare,
    description: "Complete execution history, live logs, and cancel controls",
    href: "/runs",
    keywords: ["runs", "history", "execution", "logs", "progress", "audit"],
  },

  // Rules & Config
  {
    id: "rc-sku-rules",
    title: "SKU Rules",
    category: "Rules & Config",
    icon: Binary,
    description: "Data-driven leading zero formatting and SKU normalization rules",
    href: "/rules/sku-formatting",
    keywords: ["sku", "leading zero", "normalize", "format"],
  },
  {
    id: "rc-multipliers",
    title: "Multiplier Rules",
    category: "Rules & Config",
    icon: Calculator,
    description: "Distributor-specific SKU unit multipliers and conversion factors",
    href: "/rules/multipliers",
    keywords: ["multiplier", "sku multiplier", "conversion", "pcs", "crt"],
  },
  {
    id: "rc-users",
    title: "Users Management",
    category: "Rules & Config",
    icon: Users,
    description: "Manage operator & superuser accounts and permissions",
    href: "/users",
    keywords: ["user", "superuser", "operator", "accounts", "rbac"],
  },
  {
    id: "rc-audit-logs",
    title: "Audit Logs",
    category: "Rules & Config",
    icon: ShieldAlert,
    description: "Immutable trail of system operations and configuration updates",
    href: "/audit-logs",
    keywords: ["audit", "logs", "security", "history", "actions"],
  },
  {
    id: "rc-settings",
    title: "Settings",
    category: "Rules & Config",
    icon: Settings,
    description: "System timeouts, retry policies, and global credentials",
    href: "/settings",
    keywords: ["settings", "config", "timeout", "system", "preferences"],
  },

  // Theme
  {
    id: "th-light",
    title: "Light Mode",
    category: "Theme",
    icon: Sun,
    description: "Switch application appearance to light theme",
    keywords: ["light", "theme", "mode", "bright", "white"],
    badge: "Theme",
  },
  {
    id: "th-dark",
    title: "Dark Mode",
    category: "Theme",
    icon: Moon,
    description: "Switch application appearance to dark theme",
    keywords: ["dark", "theme", "mode", "night", "black"],
    badge: "Theme",
  },
  {
    id: "th-system",
    title: "System Preference",
    category: "Theme",
    icon: Laptop,
    description: "Sync application appearance with your operating system",
    keywords: ["system", "theme", "auto", "os", "device"],
    badge: "Theme",
  },
];

interface CommandMenuProps {
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}

export function CommandMenu({
  open: controlledOpen,
  onOpenChange: setControlledOpen,
}: CommandMenuProps) {
  const [internalOpen, setInternalOpen] = React.useState(false);
  const isControlled = controlledOpen !== undefined;
  const open = isControlled ? controlledOpen : internalOpen;
  const setOpen = React.useCallback(
    (nextOpen: boolean) => {
      if (!isControlled) {
        setInternalOpen(nextOpen);
      }
      setControlledOpen?.(nextOpen);
    },
    [isControlled, setControlledOpen]
  );

  const [query, setQuery] = React.useState("");
  const [selectedIndex, setSelectedIndex] = React.useState(0);
  const router = useRouter();
  const { setTheme } = useTheme();
  const inputRef = React.useRef<HTMLInputElement>(null);
  const listRef = React.useRef<HTMLDivElement>(null);

  // Global keyboard shortcut: Cmd+K / Ctrl+K
  React.useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen(!open);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, setOpen]);

  // Reset query and focus when opening
  React.useEffect(() => {
    if (open) {
      setQuery("");
      setSelectedIndex(0);
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }, [open]);

  // Filter items based on query
  const filteredItems = React.useMemo(() => {
    const trimmed = query.trim().toLowerCase();
    if (!trimmed) return COMMAND_ITEMS;

    return COMMAND_ITEMS.filter((item) => {
      if (item.title.toLowerCase().includes(trimmed)) return true;
      if (item.category.toLowerCase().includes(trimmed)) return true;
      if (item.description?.toLowerCase().includes(trimmed)) return true;
      if (item.keywords?.some((k) => k.toLowerCase().includes(trimmed))) return true;
      return false;
    });
  }, [query]);

  // Reset selected index when filtered list changes
  React.useEffect(() => {
    setSelectedIndex(0);
  }, [filteredItems]);

  const handleSelect = React.useCallback(
    (item: CommandItem) => {
      setOpen(false);

      if (item.id === "th-light") {
        setTheme("light");
        return;
      }
      if (item.id === "th-dark") {
        setTheme("dark");
        return;
      }
      if (item.id === "th-system") {
        setTheme("system");
        return;
      }

      if (item.action) {
        item.action();
      } else if (item.href) {
        router.push(item.href);
      }
    },
    [router, setOpen, setTheme]
  );

  // Keyboard navigation inside list
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setSelectedIndex((prev) =>
        prev < filteredItems.length - 1 ? prev + 1 : 0
      );
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setSelectedIndex((prev) =>
        prev > 0 ? prev - 1 : filteredItems.length - 1
      );
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (filteredItems[selectedIndex]) {
        handleSelect(filteredItems[selectedIndex]);
      }
    } else if (e.key === "Escape") {
      e.preventDefault();
      setOpen(false);
    }
  };

  // Scroll active item into view
  React.useEffect(() => {
    const activeEl = listRef.current?.querySelector(`[data-index="${selectedIndex}"]`);
    if (activeEl) {
      activeEl.scrollIntoView({ block: "nearest" });
    }
  }, [selectedIndex]);

  // Group filtered items by category preserving category order
  const categories: Array<CommandItem["category"]> = [
    "Workflows",
    "Operations",
    "Rules & Config",
    "Theme",
  ];

  let itemCounter = 0;

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogPortal>
        <DialogBackdrop />
        <DialogPrimitive.Popup
          data-slot="command-dialog-popup"
          className="fixed left-[50%] top-[20%] z-50 w-full max-w-xl translate-x-[-50%] border border-border bg-background shadow-2xl duration-150 rounded-lg overflow-hidden data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95 outline-none font-sans"
        >
          {/* Header search bar */}
          <div className="flex items-center border-b border-border px-3.5 py-2.5 gap-2.5 bg-muted/20">
            <Search className="size-4 text-muted-foreground shrink-0" />
            <input
              ref={inputRef}
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Search workflows, operations, rules, theme..."
              className="flex-1 bg-transparent text-sm text-foreground placeholder:text-muted-foreground focus:outline-none"
              aria-label="Command search"
            />
            {query && (
              <button
                onClick={() => setQuery("")}
                className="text-xs text-muted-foreground hover:text-foreground px-1 py-0.5 rounded cursor-pointer"
              >
                Clear
              </button>
            )}
            <kbd className="hidden sm:inline-flex items-center gap-0.5 rounded border border-border bg-muted/60 px-1.5 py-0.5 text-[10px] font-mono text-muted-foreground">
              ESC
            </kbd>
          </div>

          {/* Items List */}
          <div
            ref={listRef}
            className="max-h-80 overflow-y-auto p-2 divide-y divide-border/30 scroll-smooth"
            role="listbox"
          >
            {filteredItems.length === 0 ? (
              <div className="py-10 text-center text-xs text-muted-foreground">
                <Search className="size-8 mx-auto mb-2 opacity-30" />
                No matching workflows or commands found for &ldquo;{query}&rdquo;
              </div>
            ) : (
              categories.map((category) => {
                const itemsInCategory = filteredItems.filter(
                  (item) => item.category === category
                );
                if (itemsInCategory.length === 0) return null;

                return (
                  <div key={category} className="py-1 first:pt-0 last:pb-0">
                    <div className="px-2 py-1.5 text-[10px] font-mono font-semibold uppercase tracking-wider text-muted-foreground/80">
                      {category}
                    </div>
                    <div className="space-y-0.5">
                      {itemsInCategory.map((item) => {
                        const currentIndex = itemCounter++;
                        const isSelected = selectedIndex === currentIndex;
                        const Icon = item.icon;

                        return (
                          <div
                            key={item.id}
                            data-index={currentIndex}
                            role="option"
                            aria-selected={isSelected}
                            onClick={() => handleSelect(item)}
                            onMouseEnter={() => setSelectedIndex(currentIndex)}
                            className={cn(
                              "flex items-center justify-between gap-3 px-2.5 py-2 rounded-md text-xs cursor-pointer select-none transition-colors",
                              isSelected
                                ? "bg-accent text-accent-foreground"
                                : "text-foreground hover:bg-accent/50"
                            )}
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <div
                                className={cn(
                                  "size-7 rounded flex items-center justify-center shrink-0 transition-colors border",
                                  isSelected
                                    ? "bg-background border-border text-foreground shadow-xs"
                                    : "bg-muted/50 border-transparent text-muted-foreground"
                                )}
                              >
                                <Icon className="size-3.5" />
                              </div>
                              <div className="flex flex-col min-w-0">
                                <div className="flex items-center gap-1.5">
                                  <span className="font-medium truncate">
                                    {item.title}
                                  </span>
                                  {item.badge && (
                                    <Badge
                                      variant="secondary"
                                      className="text-[9px] px-1 py-0 font-mono uppercase"
                                    >
                                      {item.badge}
                                    </Badge>
                                  )}
                                </div>
                                {item.description && (
                                  <span className="text-[11px] text-muted-foreground truncate max-w-sm">
                                    {item.description}
                                  </span>
                                )}
                              </div>
                            </div>

                            <div className="flex items-center gap-1 shrink-0">
                              {isSelected && (
                                <span className="flex items-center gap-1 text-[10px] text-muted-foreground font-mono">
                                  Select <CornerDownLeft className="size-2.5" />
                                </span>
                              )}
                              {!isSelected && item.href && (
                                <ArrowRight className="size-3 text-muted-foreground/50" />
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Footer keyboard hints */}
          <div className="flex items-center justify-between border-t border-border bg-muted/40 px-3.5 py-2 text-[10px] text-muted-foreground font-mono">
            <div className="flex items-center gap-3">
              <span className="flex items-center gap-1">
                <kbd className="rounded border border-border bg-background px-1 py-0.5">↑</kbd>
                <kbd className="rounded border border-border bg-background px-1 py-0.5">↓</kbd>
                Navigate
              </span>
              <span className="flex items-center gap-1">
                <kbd className="rounded border border-border bg-background px-1.5 py-0.5">↵</kbd>
                Execute
              </span>
            </div>
            <div className="flex items-center gap-1.5 text-[10px]">
              <Command className="size-2.5" />
              <span>Global Palette</span>
            </div>
          </div>
        </DialogPrimitive.Popup>
      </DialogPortal>
    </Dialog>
  );
}

export function SearchTrigger({
  onClick,
  className,
}: {
  onClick?: () => void;
  className?: string;
}) {
  return (
    <Button
      variant="outline"
      size="sm"
      onClick={onClick}
      className={cn(
        "relative h-8 w-auto justify-start rounded-md bg-muted/40 text-xs text-muted-foreground shadow-none px-2 sm:px-3 sm:w-56 md:w-64 border-border/80 hover:bg-muted/60 hover:text-foreground cursor-pointer",
        className
      )}
      aria-label="Open global search palette"
    >
      <Search className="size-3.5 shrink-0 sm:mr-2" />
      <span className="hidden sm:inline-flex truncate">Search workflows, rules...</span>
      <kbd className="pointer-events-none absolute right-1.5 top-1.5 hidden h-5 select-none items-center gap-0.5 rounded border border-border bg-background px-1.5 font-mono text-[10px] font-medium text-muted-foreground opacity-100 sm:flex">
        <span className="text-[10px]">⌘</span>K
      </kbd>
    </Button>
  );
}

export const SearchButton = SearchTrigger;
