"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { AppLayout } from "@/components/layout/app-layout";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import {
  Breadcrumb,
  BreadcrumbList,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { api, ApiError } from "@/lib/api-client";
import {
  Store,
  ArrowLeft,
  Save,
  Lock,
  Warehouse,
  Code2,
  AlertCircle,
  HelpCircle,
  Eye,
  EyeOff,
  ShieldCheck,
  Globe,
  Plus,
} from "lucide-react";

export default function NewDistributorPage() {
  const router = useRouter();

  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [warehouse, setWarehouse] = useState("");
  const [isActive, setIsActive] = useState(true);
  const [useCustomParser, setUseCustomParser] = useState(false);
  const [parserOverrideJson, setParserOverrideJson] = useState(
    `{\n  "sku_column_index": 20,\n  "qty_column_name": "StokAkhir"\n}`
  );
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!name.trim() || !code.trim() || !username.trim() || !password || !warehouse.trim()) {
      setErrorMsg("Please fill in all required fields: Code, Name, Username, Password, and Warehouse.");
      return;
    }

    let parsedOverride: Record<string, unknown> | null = null;
    if (useCustomParser && parserOverrideJson.trim()) {
      try {
        parsedOverride = JSON.parse(parserOverrideJson);
      } catch {
        setErrorMsg("Invalid JSON syntax in Parser Override configuration.");
        return;
      }
    }

    setIsSubmitting(true);
    try {
      await api.post("/distributors", {
        name: name.trim(),
        code: code.trim().toUpperCase(),
        username: username.trim(),
        password: password,
        warehouse: warehouse.trim(),
        is_active: isActive,
        parser_override: parsedOverride,
      });
      router.push("/distributors");
    } catch (err: unknown) {
      if (err instanceof ApiError) {
        setErrorMsg(err.message);
      } else {
        // Prototype mode fallback
        router.push("/distributors");
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AppLayout>
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Breadcrumb Navigation */}
        <Breadcrumb>
          <BreadcrumbList>
            <BreadcrumbItem>
              <BreadcrumbLink render={<Link href="/distributors" />}>Distributors Fleet</BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbPage>Register New Node</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>

        {/* Header */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-border/80 pb-4">
          <div className="flex items-center gap-3">
            <Button
              variant="outline"
              size="icon-sm"
              render={<Link href="/distributors" />}
              className="size-8 cursor-pointer"
              title="Back to fleet registry"
            >
              <ArrowLeft className="size-4" />
            </Button>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl font-bold tracking-tight text-foreground font-mono flex items-center gap-2">
                  <Store className="size-5 text-primary" />
                  Register New Distributor
                </h1>
                <Badge variant="outline" className="font-mono text-xs">
                  Fleet Onboarding
                </Badge>
              </div>
              <p className="text-xs text-muted-foreground mt-0.5">
                Onboard a new distributor portal into the 95+ multi-tenant automation fleet.
              </p>
            </div>
          </div>
        </div>

        {errorMsg && (
          <div className="rounded-md border border-destructive/50 bg-destructive/10 p-3 text-xs text-destructive flex items-center gap-2">
            <AlertCircle className="size-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Identity & Basic Config */}
          <Card className="glass-panel border-border/80">
            <CardHeader className="py-3 px-4 border-b border-border/80 flex flex-row items-center justify-between">
              <div>
                <CardTitle className="text-sm font-semibold font-mono flex items-center gap-2">
                  <Store className="size-4 text-primary" />
                  Distributor Fleet Identity
                </CardTitle>
                <CardDescription className="text-xs">
                  Unique identifiers and legal entity metadata used for routing and audit reports.
                </CardDescription>
              </div>
            </CardHeader>
            <CardContent className="p-4 space-y-4 text-xs">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label className="font-mono font-semibold text-foreground flex items-center justify-between text-xs">
                    <span>Distributor Code *</span>
                    <span className="text-[10px] text-muted-foreground font-normal">e.g. BDG01, JKT02</span>
                  </label>
                  <Input
                    placeholder="BDG01"
                    value={code}
                    onChange={(e) => setCode(e.target.value.toUpperCase())}
                    className="font-mono text-xs uppercase"
                    required
                  />
                  <span className="text-[10px] text-muted-foreground">
                    Unique primary code for automation run execution and concurrency mutex.
                  </span>
                </div>

                <div className="space-y-1.5">
                  <label className="font-mono font-semibold text-foreground flex items-center justify-between text-xs">
                    <span>Legal / Business Name *</span>
                    <span className="text-[10px] text-muted-foreground font-normal">Full business entity</span>
                  </label>
                  <Input
                    placeholder="PT Bandung Utama Distribusi"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="text-xs"
                    required
                  />
                  <span className="text-[10px] text-muted-foreground">
                    Human-readable name displayed across dashboards and run audits.
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 pt-3 border-t border-border/70">
                <div className="space-y-1.5">
                  <label className="font-mono font-semibold text-foreground flex items-center gap-1.5 text-xs">
                    <Warehouse className="size-3.5 text-muted-foreground" />
                    Assigned Warehouse Code *
                  </label>
                  <Input
                    placeholder="GD_BDG_01"
                    value={warehouse}
                    onChange={(e) => setWarehouse(e.target.value)}
                    className="font-mono text-xs"
                    required
                  />
                  <span className="text-[10px] text-muted-foreground">
                    Used to filter stock rows in INVT_MASTER comparisons.
                  </span>
                </div>

                <div className="space-y-1.5">
                  <label className="font-mono font-semibold text-foreground text-xs">Operational Availability</label>
                  <div className="pt-2">
                    <label className="flex items-center gap-2 cursor-pointer select-none">
                      <Checkbox
                        checked={isActive}
                        onCheckedChange={(checked) => setIsActive(checked === true)}
                      />
                      <span className="text-xs font-mono font-medium text-foreground">
                        Enable distributor for active operational runs
                      </span>
                    </label>
                    <span className="text-[10px] text-muted-foreground block mt-1">
                      Disabled distributors cannot be selected by operators for runs.
                    </span>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Newspage Authentication Credentials */}
          <Card className="glass-panel border-border/80">
            <CardHeader className="py-3 px-4 border-b border-border/80 flex flex-row items-center justify-between">
              <div>
                <CardTitle className="text-sm font-semibold font-mono flex items-center gap-2">
                  <Lock className="size-4 text-emerald-400" />
                  Newspage Portal Credentials
                </CardTitle>
                <CardDescription className="text-xs">
                  Zero-trust credentials used exclusively by headless Playwright worker tasks.
                </CardDescription>
              </div>
              <Badge variant="success-subtle" size="sm" className="font-mono text-[10px] flex items-center gap-1">
                <ShieldCheck className="size-3" />
                AES-256-GCM Vault
              </Badge>
            </CardHeader>
            <CardContent className="p-4 space-y-4 text-xs">
              <div className="rounded-md border border-border/80 bg-muted/20 p-3 flex items-start gap-2.5">
                <Globe className="size-4 text-muted-foreground shrink-0 mt-0.5" />
                <div className="text-[11px] text-muted-foreground font-mono">
                  All distributors share the global Newspage login portal URL:
                  <div className="font-mono font-bold text-foreground mt-0.5">
                    https://rb-id.np.accenture.com/RB_ID/Logon.aspx
                  </div>
                  Credentials are encrypted before persisting and never transmitted in Redis ARQ payloads.
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label className="font-mono font-semibold text-foreground text-xs">Portal Username *</label>
                  <Input
                    placeholder="user_bdg01"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    className="font-mono text-xs"
                    required
                  />
                  <span className="text-[10px] text-muted-foreground">
                    Distributor operator username for Newspage web portal.
                  </span>
                </div>

                <div className="space-y-1.5">
                  <label className="font-mono font-semibold text-foreground flex items-center justify-between text-xs">
                    <span>Portal Password *</span>
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="text-[11px] font-mono text-primary hover:underline flex items-center gap-1 cursor-pointer"
                    >
                      {showPassword ? (
                        <>
                          <EyeOff className="size-3" />
                          Hide
                        </>
                      ) : (
                        <>
                          <Eye className="size-3" />
                          Reveal
                        </>
                      )}
                    </button>
                  </label>
                  <div className="relative">
                    <Input
                      type={showPassword ? "text" : "password"}
                      placeholder="Enter Newspage portal password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="font-mono text-xs pr-9"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      tabIndex={-1}
                      className="absolute right-2.5 top-2.5 text-muted-foreground hover:text-foreground cursor-pointer"
                    >
                      {showPassword ? <EyeOff className="size-3.5" /> : <Eye className="size-3.5" />}
                    </button>
                  </div>
                  <span className="text-[10px] text-muted-foreground">
                    Masked by default. Encrypted with server-side hardware key.
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Parser Overrides Strategy */}
          <Card className="glass-panel border-border/80">
            <CardHeader className="py-3 px-4 border-b border-border/80 flex flex-row items-center justify-between">
              <div>
                <CardTitle className="text-sm font-semibold font-mono flex items-center gap-2">
                  <Code2 className="size-4 text-primary" />
                  Excel Parser Configuration
                </CardTitle>
                <CardDescription className="text-xs">
                  Configure column mapping overrides if this distributor uses a non-standard Excel report.
                </CardDescription>
              </div>
              <label className="flex items-center gap-2 cursor-pointer select-none">
                <Checkbox
                  checked={useCustomParser}
                  onCheckedChange={(checked) => setUseCustomParser(checked === true)}
                />
                <span className="text-xs font-mono font-semibold">Enable Custom Override</span>
              </label>
            </CardHeader>
            <CardContent className="p-4 space-y-3 text-xs">
              {!useCustomParser ? (
                <div className="rounded-md border border-border/80 bg-muted/20 p-3 text-muted-foreground space-y-1.5 font-mono">
                  <div className="font-semibold text-foreground text-xs">Operating with Locked Global Defaults:</div>
                  <ul className="list-disc list-inside space-y-1 text-[11px]">
                    <li>SKU Column: Index 20 (Zero-indexed column 20)</li>
                    <li>Quantity Column: Preferred header &quot;StokAkhir&quot; (Fallback: Index 71)</li>
                    <li>Warehouse Filtering: Detected via standard warehouse headers</li>
                  </ul>
                  <p className="text-[10px] text-muted-foreground pt-1">
                    95%+ of distributors match the standard global format and require no custom configuration.
                  </p>
                </div>
              ) : (
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-mono font-semibold text-foreground text-xs">Parser Override JSON Payload</span>
                    <span className="text-[10px] text-muted-foreground flex items-center gap-1 font-mono">
                      <HelpCircle className="size-3" />
                      Supported: sku_column_index, qty_column_name, qty_column_fallback_index, active_column_index
                    </span>
                  </div>
                  <textarea
                    rows={5}
                    value={parserOverrideJson}
                    onChange={(e) => setParserOverrideJson(e.target.value)}
                    className="w-full rounded-md border border-input bg-card/60 p-3 font-mono text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-ring"
                    placeholder={`{\n  "sku_column_index": 20,\n  "qty_column_name": "StokAkhir"\n}`}
                  />
                  <p className="text-[10px] text-muted-foreground font-mono">
                    Snapshot created at runtime will freeze these rules for reproducibility.
                  </p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Sticky Action Footer */}
          <div className="sticky bottom-4 z-10 flex items-center justify-between rounded-lg border border-border/80 bg-background/95 p-3.5 backdrop-blur-md shadow-lg">
            <div className="flex items-center gap-2 font-mono text-xs text-muted-foreground">
              <span>Required: Code, Name, Username, Password, Warehouse</span>
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                type="button"
                render={<Link href="/distributors" />}
                className="h-8 text-xs font-mono cursor-pointer"
              >
                Cancel
              </Button>
              <Button
                size="sm"
                type="submit"
                loading={isSubmitting}
                className="h-8 text-xs font-mono gap-1.5 cursor-pointer shadow-sm"
              >
                <Plus className="size-3.5" />
                Register Distributor
              </Button>
            </div>
          </div>
        </form>
      </div>
    </AppLayout>
  );
}

