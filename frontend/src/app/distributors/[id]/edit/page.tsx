"use client";

import React, { useState, useEffect, use } from "react";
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
import { DistributorDetail } from "@/app/distributors/page";
import {
  Store,
  ArrowLeft,
  Save,
  Lock,
  Warehouse,
  Code2,
  AlertCircle,
  HelpCircle,
  KeyRound,
  Eye,
  EyeOff,
  ShieldCheck,
} from "lucide-react";

export default function EditDistributorPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params);
  const router = useRouter();

  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState(""); // optional for rotation
  const [showPassword, setShowPassword] = useState(false);
  const [warehouse, setWarehouse] = useState("");
  const [isActive, setIsActive] = useState(true);
  const [useCustomParser, setUseCustomParser] = useState(false);
  const [parserOverrideJson, setParserOverrideJson] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    async function loadData() {
      setIsLoading(true);
      try {
        const data = await api.get<DistributorDetail>(`/distributors/${resolvedParams.id}`);
        if (data) {
          setName(data.name || "");
          setCode(data.code || "");
          setUsername(data.username || "");
          setWarehouse(data.warehouse || "");
          setIsActive(data.is_active ?? true);
          if (data.parser_override && Object.keys(data.parser_override).length > 0) {
            setUseCustomParser(true);
            setParserOverrideJson(JSON.stringify(data.parser_override, null, 2));
          } else {
            setUseCustomParser(false);
            setParserOverrideJson("");
          }
        }
      } catch {
        // Fallback for prototype mode
        if (resolvedParams.id === "dist_1") {
          setName("Bandung Utama Distribusi");
          setCode("BDG01");
          setUsername("user_bdg01");
          setWarehouse("GD_BDG_01");
          setIsActive(true);
          setUseCustomParser(true);
          setParserOverrideJson(
            JSON.stringify({ sku_column_index: 20, qty_column_name: "StokAkhir" }, null, 2)
          );
        } else {
          setName("Jakarta Megah Niaga");
          setCode("JKT02");
          setUsername("user_jkt02");
          setWarehouse("GD_JKT_02");
          setIsActive(true);
          setUseCustomParser(false);
        }
      } finally {
        setIsLoading(false);
      }
    }
    loadData();
  }, [resolvedParams.id]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!name.trim() || !code.trim() || !username.trim() || !warehouse.trim()) {
      setErrorMsg("Please fill in all required fields: Code, Name, Username, and Warehouse.");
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
      const payload: Record<string, unknown> = {
        name: name.trim(),
        code: code.trim().toUpperCase(),
        username: username.trim(),
        warehouse: warehouse.trim(),
        is_active: isActive,
        parser_override: parsedOverride,
      };

      if (password.trim()) {
        payload.password = password;
      }

      await api.put(`/distributors/${resolvedParams.id}`, payload);
      router.push(`/distributors/${resolvedParams.id}`);
    } catch (err: unknown) {
      if (err instanceof ApiError) {
        setErrorMsg(err.message);
      } else {
        router.push(`/distributors/${resolvedParams.id}`);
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
              <BreadcrumbLink render={<Link href={`/distributors/${resolvedParams.id}`} />}>
                {code || resolvedParams.id}
              </BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbPage>Edit Configuration</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>

        {/* Header */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-border/80 pb-4">
          <div className="flex items-center gap-3">
            <Button
              variant="outline"
              size="icon-sm"
              render={<Link href={`/distributors/${resolvedParams.id}`} />}
              className="size-8 cursor-pointer"
              title="Back to detail overview"
            >
              <ArrowLeft className="size-4" />
            </Button>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl font-bold tracking-tight text-foreground font-mono flex items-center gap-2">
                  <Store className="size-5 text-primary" />
                  Edit Distributor Node
                </h1>
                <Badge variant="outline" className="font-mono text-xs text-primary">
                  {code || resolvedParams.id}
                </Badge>
              </div>
              <p className="text-xs text-muted-foreground mt-0.5">
                Update warehouse mappings, rotate credentials, or configure custom parser overrides.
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
          {/* Identity & Basic Info */}
          <Card className="glass-panel border-border/80">
            <CardHeader className="py-3 px-4 border-b border-border/80 flex flex-row items-center justify-between">
              <div>
                <CardTitle className="text-sm font-semibold font-mono flex items-center gap-2">
                  <Store className="size-4 text-primary" />
                  Distributor & Entity Settings
                </CardTitle>
                <CardDescription className="text-xs">
                  Changes apply immediately for new runs. Active runs keep their execution snapshot.
                </CardDescription>
              </div>
            </CardHeader>
            <CardContent className="p-4 space-y-4 text-xs">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label className="font-mono font-semibold text-foreground flex items-center justify-between text-xs">
                    <span>Distributor Code *</span>
                    <span className="text-[10px] text-muted-foreground font-normal">e.g. BDG01</span>
                  </label>
                  <Input
                    placeholder="BDG01"
                    value={code}
                    onChange={(e) => setCode(e.target.value.toUpperCase())}
                    className="font-mono text-xs uppercase"
                    required
                    disabled={isLoading}
                  />
                  <span className="text-[10px] text-muted-foreground">
                    Distributor unique primary code identifier.
                  </span>
                </div>

                <div className="space-y-1.5">
                  <label className="font-mono font-semibold text-foreground flex items-center justify-between text-xs">
                    <span>Distributor Legal Name *</span>
                    <span className="text-[10px] text-muted-foreground font-normal">Legal entity</span>
                  </label>
                  <Input
                    placeholder="Distributor legal name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="text-xs"
                    required
                    disabled={isLoading}
                  />
                  <span className="text-[10px] text-muted-foreground">
                    Reporting and operational label.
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
                    disabled={isLoading}
                  />
                  <span className="text-[10px] text-muted-foreground">
                    INVT_MASTER filtering key.
                  </span>
                </div>

                <div className="space-y-1.5">
                  <label className="font-mono font-semibold text-foreground text-xs">Operational Availability</label>
                  <div className="pt-2">
                    <label className="flex items-center gap-2 cursor-pointer select-none">
                      <Checkbox
                        checked={isActive}
                        onCheckedChange={(checked) => setIsActive(checked === true)}
                        disabled={isLoading}
                      />
                      <span className="text-xs font-mono font-medium text-foreground">
                        Distributor Active & Runnable
                      </span>
                    </label>
                    <span className="text-[10px] text-muted-foreground block mt-1">
                      Uncheck to temporarily prevent new automation jobs on this distributor.
                    </span>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Newspage Portal Credentials */}
          <Card className="glass-panel border-border/80">
            <CardHeader className="py-3 px-4 border-b border-border/80 flex flex-row items-center justify-between">
              <div>
                <CardTitle className="text-sm font-semibold font-mono flex items-center gap-2">
                  <Lock className="size-4 text-emerald-400" />
                  Portal Authentication & Key Rotation
                </CardTitle>
                <CardDescription className="text-xs">
                  Credentials are encrypted with AES-256-GCM. Never transmitted in plaintext.
                </CardDescription>
              </div>
              <Badge variant="success-subtle" size="sm" className="font-mono text-[10px] flex items-center gap-1">
                <ShieldCheck className="size-3" />
                AES-256-GCM Encrypted
              </Badge>
            </CardHeader>
            <CardContent className="p-4 space-y-4 text-xs">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label className="font-mono font-semibold text-foreground text-xs">Newspage Username *</label>
                  <Input
                    placeholder="user_bdg01"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    className="font-mono text-xs"
                    required
                    disabled={isLoading}
                  />
                  <span className="text-[10px] text-muted-foreground">
                    Portal login user identity.
                  </span>
                </div>

                <div className="space-y-1.5">
                  <label className="font-mono font-semibold text-foreground flex items-center justify-between text-xs">
                    <span className="flex items-center gap-1.5">
                      <KeyRound className="size-3.5 text-amber-400" />
                      Rotate Password (Optional)
                    </span>
                    {password && (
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
                    )}
                  </label>
                  <div className="relative">
                    <Input
                      type={showPassword ? "text" : "password"}
                      placeholder="Leave blank to keep existing encrypted password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="font-mono text-xs pr-9"
                      disabled={isLoading}
                    />
                    {password && (
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        tabIndex={-1}
                        className="absolute right-2.5 top-2.5 text-muted-foreground hover:text-foreground cursor-pointer"
                      >
                        {showPassword ? <EyeOff className="size-3.5" /> : <Eye className="size-3.5" />}
                      </button>
                    )}
                  </div>
                  <span className="text-[10px] text-muted-foreground">
                    Only provide a value if you need to update the Newspage portal password.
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
                  Parser Strategy & Overrides
                </CardTitle>
                <CardDescription className="text-xs">
                  Override global column detection defaults for non-standard distributor Excel formats.
                </CardDescription>
              </div>
              <label className="flex items-center gap-2 cursor-pointer select-none">
                <Checkbox
                  checked={useCustomParser}
                  onCheckedChange={(checked) => {
                    const enabled = checked === true;
                    setUseCustomParser(enabled);
                    if (enabled && !parserOverrideJson) {
                      setParserOverrideJson(
                        `{\n  "sku_column_index": 20,\n  "qty_column_name": "StokAkhir"\n}`
                      );
                    }
                  }}
                  disabled={isLoading}
                />
                <span className="text-xs font-mono font-semibold">Enable Custom Override</span>
              </label>
            </CardHeader>
            <CardContent className="p-4 space-y-3 text-xs">
              {!useCustomParser ? (
                <div className="rounded-md border border-border/80 bg-muted/20 p-3 text-muted-foreground space-y-1.5 font-mono">
                  <div className="font-semibold text-foreground text-xs">Active Mode: Global Parser Defaults</div>
                  <ul className="list-disc list-inside space-y-1 text-[11px]">
                    <li>SKU Column: Index 20 (Column U)</li>
                    <li>Quantity Header: StokAkhir (Fallback: Index 71)</li>
                  </ul>
                </div>
              ) : (
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-mono font-semibold text-foreground text-xs">Parser Override JSON Payload</span>
                    <span className="text-[10px] text-muted-foreground flex items-center gap-1 font-mono">
                      <HelpCircle className="size-3" />
                      JSON syntax strictly validated before saving
                    </span>
                  </div>
                  <textarea
                    rows={5}
                    value={parserOverrideJson}
                    onChange={(e) => setParserOverrideJson(e.target.value)}
                    className="w-full rounded-md border border-input bg-card/60 p-3 font-mono text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-ring"
                    placeholder={`{\n  "sku_column_index": 20,\n  "qty_column_name": "StokAkhir"\n}`}
                    disabled={isLoading}
                  />
                </div>
              )}
            </CardContent>
          </Card>

          {/* Sticky Action Footer */}
          <div className="sticky bottom-4 z-10 flex items-center justify-between rounded-lg border border-border/80 bg-background/95 p-3.5 backdrop-blur-md shadow-lg">
            <div className="flex items-center gap-2 font-mono text-xs text-muted-foreground">
              <span>Code: <strong className="text-foreground">{code || resolvedParams.id}</strong></span>
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                type="button"
                render={<Link href={`/distributors/${resolvedParams.id}`} />}
                className="h-8 text-xs font-mono cursor-pointer"
              >
                Cancel
              </Button>
              <Button
                size="sm"
                type="submit"
                loading={isSubmitting}
                disabled={isLoading}
                className="h-8 text-xs font-mono gap-1.5 cursor-pointer shadow-sm"
              >
                <Save className="size-3.5" />
                Save Configuration
              </Button>
            </div>
          </div>
        </form>
      </div>
    </AppLayout>
  );
}

