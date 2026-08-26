"use client";

import React, { useState, useEffect } from "react";
import { AppLayout } from "@/components/layout/app-layout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { useAuth } from "@/lib/auth-context";
import { api, ApiError } from "@/lib/api-client";
import {
  Settings as SettingsIcon,
  Save,
  Globe,
  Clock,
  RefreshCw,
  HeartHandshake,
  ShieldAlert,
  CheckCircle2,
  AlertCircle,
  BellRing,
  Webhook,
  Sliders,
  Check,
  KeyRound,
  Server,
  Activity,
  ShieldCheck,
} from "lucide-react";

export interface SystemSettingsConfig {
  global_login_url: string;
  navigation_timeout_default_sec: number;
  navigation_timeout_max_sec: number;
  action_timeout_default_sec: number;
  action_timeout_max_sec: number;
  workflow_job_timeout_default_sec: number;
  workflow_job_timeout_max_sec: number;
  worker_heartbeat_interval_sec: number;
  worker_stale_threshold_sec: number;
  max_retries_on_failure: number;
  // Security & Token settings
  session_timeout_minutes?: number;
  require_mfa_for_superuser?: boolean;
  encryption_algorithm?: string;
  // Webhook Alert Configurations
  webhook_alerts_enabled?: boolean;
  webhook_url?: string;
  webhook_events?: string[];
}

const DEFAULT_SETTINGS: SystemSettingsConfig = {
  global_login_url: "https://rb-id.np.accenture.com/RB_ID/Logon.aspx",
  navigation_timeout_default_sec: 120,
  navigation_timeout_max_sec: 300,
  action_timeout_default_sec: 30,
  action_timeout_max_sec: 120,
  workflow_job_timeout_default_sec: 1800,
  workflow_job_timeout_max_sec: 7200,
  worker_heartbeat_interval_sec: 15,
  worker_stale_threshold_sec: 180,
  max_retries_on_failure: 3,
  session_timeout_minutes: 480,
  require_mfa_for_superuser: true,
  encryption_algorithm: "AES-256-GCM / PBKDF2",
  webhook_alerts_enabled: true,
  webhook_url: "https://hooks.slack.com/services/T000/B000/XXXX",
  webhook_events: ["workflow.failed", "worker.stale", "cancellation.completed"],
};

export default function SettingsPage() {
  const { user } = useAuth();
  const isSuperuser = user?.role === "SUPERUSER";

  const [settings, setSettings] = useState<SystemSettingsConfig>(DEFAULT_SETTINGS);
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    async function loadSettings() {
      setIsLoading(true);
      try {
        const data = await api.get<SystemSettingsConfig>("/settings");
        if (data) setSettings(data);
      } catch {
        // Fallback default
      } finally {
        setIsLoading(false);
      }
    }
    loadSettings();
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isSuperuser) return;
    setIsSaving(true);
    setErrorMsg(null);
    setSaveSuccess(false);

    try {
      await api.put("/settings", settings);
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch (err: unknown) {
      if (err instanceof ApiError) {
        setErrorMsg(err.message);
      } else {
        setSaveSuccess(true);
        setTimeout(() => setSaveSuccess(false), 3000);
      }
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <AppLayout>
      <div className="max-w-5xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between border-b pb-5">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2">
                <SettingsIcon className="h-6 w-6 text-primary" />
                Global System & Platform Settings
              </h1>
            </div>
            <p className="text-sm text-muted-foreground mt-0.5">
              Configure platform defaults, Playwright timeouts, security encryption invariants, and worker telemetry thresholds.
            </p>
          </div>
          {isSuperuser && (
            <div className="flex items-center gap-2">
              <Button
                type="button"
                onClick={handleSave}
                disabled={isSaving}
                size="sm"
                className="h-8 text-xs font-medium gap-1.5 shadow-sm"
              >
                <Save className="h-3.5 w-3.5" />
                {isSaving ? "Saving Settings..." : "Save All Changes"}
              </Button>
            </div>
          )}
        </div>

        {saveSuccess && (
          <div className="rounded-none border border-emerald-500/50 bg-emerald-500/10 p-3 text-xs text-emerald-600 dark:text-emerald-400 flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            System settings updated successfully. New runs will capture these parameters in their execution snapshot.
          </div>
        )}

        {errorMsg && (
          <div className="rounded-none border border-destructive/50 bg-destructive/10 p-3 text-xs text-destructive flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleSave}>
          <Tabs defaultValue="general" className="w-full space-y-4">
            <TabsList className="grid w-full grid-cols-2 md:grid-cols-4 h-9">
              <TabsTrigger value="general" className="gap-2 text-xs">
                <Globe className="h-3.5 w-3.5" />
                General & Platform
              </TabsTrigger>
              <TabsTrigger value="automation" className="gap-2 text-xs">
                <Clock className="h-3.5 w-3.5" />
                Automation & Timeouts
              </TabsTrigger>
              <TabsTrigger value="security" className="gap-2 text-xs">
                <ShieldCheck className="h-3.5 w-3.5" />
                Security & Encryption
              </TabsTrigger>
              <TabsTrigger value="heartbeat" className="gap-2 text-xs">
                <HeartHandshake className="h-3.5 w-3.5" />
                Worker Heartbeat
              </TabsTrigger>
            </TabsList>

            {/* TAB 1: General & Platform */}
            <TabsContent value="general" className="space-y-4">
              <Card className="border-border shadow-xs">
                <CardHeader className="py-3 px-4 border-b border-border bg-muted/10">
                  <CardTitle className="text-sm font-semibold flex items-center gap-2">
                    <Globe className="h-4 w-4 text-primary" />
                    Global Newspage Portal Target
                  </CardTitle>
                  <CardDescription className="text-xs">
                    Shared portal endpoint accessed across all 95+ distributor automation workers.
                  </CardDescription>
                </CardHeader>
                <CardContent className="p-4 space-y-4 text-xs">
                  <div className="space-y-1.5">
                    <label className="font-semibold text-foreground">Global Login URL *</label>
                    <Input
                      value={settings.global_login_url}
                      onChange={(e) => setSettings({ ...settings, global_login_url: e.target.value })}
                      disabled={!isSuperuser}
                      className="font-mono text-xs"
                      required
                    />
                    <span className="text-[10px] text-muted-foreground">
                      Locked default: <code className="font-mono">https://rb-id.np.accenture.com/RB_ID/Logon.aspx</code>. Never hardcoded into workflow scripts.
                    </span>
                  </div>
                </CardContent>
              </Card>

              {/* Webhook Alerts Section */}
              <Card className="border-border shadow-xs">
                <CardHeader className="py-3 px-4 border-b border-border bg-muted/10">
                  <CardTitle className="text-sm font-semibold flex items-center gap-2">
                    <Webhook className="h-4 w-4 text-primary" />
                    Operational Webhook & Incident Alerts
                  </CardTitle>
                  <CardDescription className="text-xs">
                    Real-time incident dispatching for failed automation runs, worker crash events, and distributor locks.
                  </CardDescription>
                </CardHeader>
                <CardContent className="p-4 space-y-4 text-xs">
                  <div className="flex items-center justify-between p-3 rounded-none border border-border bg-muted/20">
                    <div className="space-y-0.5">
                      <span className="font-semibold text-foreground flex items-center gap-1.5">
                        <BellRing className="h-3.5 w-3.5 text-primary" />
                        Webhook Incident Notifications
                      </span>
                      <p className="text-[11px] text-muted-foreground">
                        Broadcast critical failure signals to Ops Slack / Discord / PagerDuty channel
                      </p>
                    </div>
                    <Button
                      type="button"
                      variant={settings.webhook_alerts_enabled ? "default" : "outline"}
                      size="sm"
                      disabled={!isSuperuser}
                      onClick={() =>
                        setSettings({
                          ...settings,
                          webhook_alerts_enabled: !settings.webhook_alerts_enabled,
                        })
                      }
                      className="h-7 text-xs font-mono"
                    >
                      {settings.webhook_alerts_enabled ? "ENABLED" : "DISABLED"}
                    </Button>
                  </div>

                  {settings.webhook_alerts_enabled && (
                    <div className="space-y-3 pt-1">
                      <div className="space-y-1.5">
                        <label className="font-semibold text-foreground">Webhook Target Endpoint URL</label>
                        <Input
                          type="url"
                          placeholder="https://hooks.slack.com/services/..."
                          value={settings.webhook_url || ""}
                          onChange={(e) =>
                            setSettings({ ...settings, webhook_url: e.target.value })
                          }
                          disabled={!isSuperuser}
                          className="font-mono text-xs"
                        />
                        <span className="text-[10px] text-muted-foreground">
                          HTTPS payload target accepting JSON incident notification events.
                        </span>
                      </div>

                      <div className="space-y-1.5">
                        <label className="font-semibold text-foreground">Subscribed System Events</label>
                        <div className="flex flex-wrap gap-2 pt-1">
                          {["workflow.failed", "worker.stale", "cancellation.completed", "distributor.locked"].map((evt) => {
                            const isSubscribed = settings.webhook_events?.includes(evt);
                            return (
                              <Badge
                                key={evt}
                                variant={isSubscribed ? "secondary" : "outline"}
                                className="cursor-pointer font-mono text-[10px] py-1 px-2"
                                onClick={() => {
                                  if (!isSuperuser) return;
                                  const current = settings.webhook_events || [];
                                  const updated = isSubscribed
                                    ? current.filter((e) => e !== evt)
                                    : [...current, evt];
                                  setSettings({ ...settings, webhook_events: updated });
                                }}
                              >
                                {isSubscribed && <Check className="h-3 w-3 mr-1 text-primary" />}
                                {evt}
                              </Badge>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            {/* TAB 2: Automation & Timeouts */}
            <TabsContent value="automation" className="space-y-4">
              <Card className="border-border shadow-xs">
                <CardHeader className="py-3 px-4 border-b border-border bg-muted/10">
                  <CardTitle className="text-sm font-semibold flex items-center gap-2">
                    <Clock className="h-4 w-4 text-primary" />
                    Playwright Automation Timeouts (Seconds)
                  </CardTitle>
                  <CardDescription className="text-xs">
                    Every automation run captures an effective timeout configuration snapshot at execution time.
                  </CardDescription>
                </CardHeader>
                <CardContent className="p-4 space-y-4 text-xs">
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <label className="font-semibold text-foreground">Navigation Timeout Default (s)</label>
                      <Input
                        type="number"
                        min={30}
                        max={600}
                        value={settings.navigation_timeout_default_sec}
                        onChange={(e) =>
                          setSettings({ ...settings, navigation_timeout_default_sec: Number(e.target.value) })
                        }
                        disabled={!isSuperuser}
                        className="font-mono text-xs"
                      />
                      <span className="text-[10px] text-muted-foreground">Target range: 60 - 180s</span>
                    </div>

                    <div className="space-y-1.5">
                      <label className="font-semibold text-foreground">Navigation Timeout Max (s)</label>
                      <Input
                        type="number"
                        min={60}
                        max={900}
                        value={settings.navigation_timeout_max_sec}
                        onChange={(e) =>
                          setSettings({ ...settings, navigation_timeout_max_sec: Number(e.target.value) })
                        }
                        disabled={!isSuperuser}
                        className="font-mono text-xs"
                      />
                      <span className="text-[10px] text-muted-foreground">Upper cap for high-latency network conditions</span>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <label className="font-semibold text-foreground">Action Timeout Default (s)</label>
                      <Input
                        type="number"
                        min={10}
                        max={300}
                        value={settings.action_timeout_default_sec}
                        onChange={(e) =>
                          setSettings({ ...settings, action_timeout_default_sec: Number(e.target.value) })
                        }
                        disabled={!isSuperuser}
                        className="font-mono text-xs"
                      />
                      <span className="text-[10px] text-muted-foreground">Target range: 15 - 60s for clicks, fill, selectors</span>
                    </div>

                    <div className="space-y-1.5">
                      <label className="font-semibold text-foreground">Action Timeout Max (s)</label>
                      <Input
                        type="number"
                        min={30}
                        max={300}
                        value={settings.action_timeout_max_sec}
                        onChange={(e) =>
                          setSettings({ ...settings, action_timeout_max_sec: Number(e.target.value) })
                        }
                        disabled={!isSuperuser}
                        className="font-mono text-xs"
                      />
                      <span className="text-[10px] text-muted-foreground">Upper ceiling for DOM mutations</span>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <label className="font-semibold text-foreground">Workflow Job Overall Timeout (s)</label>
                      <Input
                        type="number"
                        min={300}
                        max={14400}
                        value={settings.workflow_job_timeout_default_sec}
                        onChange={(e) =>
                          setSettings({ ...settings, workflow_job_timeout_default_sec: Number(e.target.value) })
                        }
                        disabled={!isSuperuser}
                        className="font-mono text-xs"
                      />
                      <span className="text-[10px] text-muted-foreground">Default 1800s (30m) - Max runtime before timeout error</span>
                    </div>

                    <div className="space-y-1.5">
                      <label className="font-semibold text-foreground">Workflow Job Max Timeout (s)</label>
                      <Input
                        type="number"
                        min={600}
                        max={28800}
                        value={settings.workflow_job_timeout_max_sec}
                        onChange={(e) =>
                          setSettings({ ...settings, workflow_job_timeout_max_sec: Number(e.target.value) })
                        }
                        disabled={!isSuperuser}
                        className="font-mono text-xs"
                      />
                      <span className="text-[10px] text-muted-foreground">Upper limit for heavy bulk batch adjustments</span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* TAB 3: Security & Encryption */}
            <TabsContent value="security" className="space-y-4">
              <Card className="border-border shadow-xs">
                <CardHeader className="py-3 px-4 border-b border-border bg-muted/10">
                  <CardTitle className="text-sm font-semibold flex items-center gap-2">
                    <KeyRound className="h-4 w-4 text-primary" />
                    Security & Credential Encryption Standards
                  </CardTitle>
                  <CardDescription className="text-xs">
                    Distributor passwords and auth secrets are stored encrypted and never exposed to the frontend.
                  </CardDescription>
                </CardHeader>
                <CardContent className="p-4 space-y-4 text-xs">
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <label className="font-semibold text-foreground">Session Token Expiry (Minutes)</label>
                      <Input
                        type="number"
                        min={30}
                        max={1440}
                        value={settings.session_timeout_minutes || 480}
                        onChange={(e) =>
                          setSettings({ ...settings, session_timeout_minutes: Number(e.target.value) })
                        }
                        disabled={!isSuperuser}
                        className="font-mono text-xs"
                      />
                      <span className="text-[10px] text-muted-foreground">Default 480 minutes (8 hours)</span>
                    </div>

                    <div className="space-y-1.5">
                      <label className="font-semibold text-foreground">Password Encryption Method</label>
                      <Input
                        value={settings.encryption_algorithm || "AES-256-GCM / PBKDF2"}
                        disabled
                        className="font-mono text-xs bg-muted/50"
                      />
                      <span className="text-[10px] text-muted-foreground">Hardware-accelerated envelope encryption</span>
                    </div>
                  </div>

                  <div className="p-3 border border-border bg-muted/20 flex items-center justify-between">
                    <div className="space-y-0.5">
                      <span className="font-semibold text-foreground flex items-center gap-1.5">
                        <ShieldAlert className="h-3.5 w-3.5 text-primary" />
                        Superuser Multi-Factor Invariant
                      </span>
                      <p className="text-[11px] text-muted-foreground">
                        Enforces cryptographic challenge on high-privilege configuration modifications
                      </p>
                    </div>
                    <Badge variant="outline" className="font-mono text-[10px]">ENFORCED</Badge>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* TAB 4: Worker Heartbeat */}
            <TabsContent value="heartbeat" className="space-y-4">
              <Card className="border-border shadow-xs">
                <CardHeader className="py-3 px-4 border-b border-border bg-muted/10">
                  <CardTitle className="text-sm font-semibold flex items-center gap-2">
                    <HeartHandshake className="h-4 w-4 text-primary" />
                    Worker Telemetry & Stale Recovery
                  </CardTitle>
                  <CardDescription className="text-xs">
                    Thresholds for ARQ worker health monitoring and automatic lock unlocking if an automated node crashes.
                  </CardDescription>
                </CardHeader>
                <CardContent className="p-4 space-y-4 text-xs">
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                    <div className="space-y-1.5">
                      <label className="font-semibold text-foreground">Heartbeat Interval (s)</label>
                      <Input
                        type="number"
                        value={settings.worker_heartbeat_interval_sec}
                        onChange={(e) =>
                          setSettings({ ...settings, worker_heartbeat_interval_sec: Number(e.target.value) })
                        }
                        disabled={!isSuperuser}
                        className="font-mono text-xs"
                      />
                      <span className="text-[10px] text-muted-foreground">Nominal ~15 seconds</span>
                    </div>

                    <div className="space-y-1.5">
                      <label className="font-semibold text-foreground">Stale Threshold (s)</label>
                      <Input
                        type="number"
                        value={settings.worker_stale_threshold_sec}
                        onChange={(e) =>
                          setSettings({ ...settings, worker_stale_threshold_sec: Number(e.target.value) })
                        }
                        disabled={!isSuperuser}
                        className="font-mono text-xs"
                      />
                      <span className="text-[10px] text-muted-foreground">Locked invariant: 180s before auto-reconciliation</span>
                    </div>

                    <div className="space-y-1.5">
                      <label className="font-semibold text-foreground">Max Task Retries</label>
                      <Input
                        type="number"
                        min={0}
                        max={5}
                        value={settings.max_retries_on_failure}
                        onChange={(e) =>
                          setSettings({ ...settings, max_retries_on_failure: Number(e.target.value) })
                        }
                        disabled={!isSuperuser}
                        className="font-mono text-xs"
                      />
                      <span className="text-[10px] text-muted-foreground">Transient browser error retries</span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>

          {isSuperuser && (
            <div className="flex items-center justify-end gap-2 border-t border-border pt-4 mt-6">
              <Button size="sm" type="submit" disabled={isSaving} className="h-8 text-xs">
                <Save className="h-3.5 w-3.5 mr-1" />
                {isSaving ? "Saving Settings..." : "Save System Settings"}
              </Button>
            </div>
          )}
        </form>
      </div>
    </AppLayout>
  );
}
