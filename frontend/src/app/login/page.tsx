"use client";

import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { useAuth } from "@/lib/auth-context";
import { UserRole } from "@/lib/api-client";
import { Lock, Mail, Server, ShieldCheck, ArrowRight, Shield, KeyRound, Eye, EyeOff } from "lucide-react";
import { BackgroundRippleEffect } from "@/components/ui/background-ripple-effect";
import { StatefulButton, ButtonStatus } from "@/components/ui/stateful-button";

export default function LoginPage() {
  const [email, setEmail] = useState("superuser@np-next.internal");
  const [password, setPassword] = useState("password123");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [role, setRole] = useState<UserRole>("SUPERUSER");
  const [btnStatus, setBtnStatus] = useState<ButtonStatus>("idle");
  const [error, setError] = useState<string | null>(null);
  const { login } = useAuth();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setBtnStatus("loading");
    setError(null);

    try {
      // Mock API call response for standalone UI
      const mockToken = `mock_jwt_token_${Date.now()}`;
      const mockUser = {
        id: role === "SUPERUSER" ? "usr_mock_super" : "usr_mock_operator",
        email: email,
        role: role,
        full_name: role === "SUPERUSER" ? "Superuser Admin" : "Operations Lead",
        is_active: true,
      };

      setBtnStatus("success");
      setTimeout(() => {
        login(mockToken, mockUser);
      }, 500);
    } catch (err: unknown) {
      setBtnStatus("error");
      setError(err instanceof Error ? err.message : "Failed to sign in");
      setTimeout(() => setBtnStatus("idle"), 2000);
    }
  };

  return (
    <BackgroundRippleEffect className="px-4 flex items-center justify-center min-h-screen py-12">
      <div className="w-full max-w-md space-y-4">
        <Card className="border-border/60 bg-card/95 backdrop-blur-md shadow-2xl rounded-none">
          <CardHeader className="space-y-1.5 text-center pb-4">
            <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-none bg-primary/10 text-primary border border-primary/20">
              <Server className="h-6 w-6" />
            </div>
            <CardTitle className="text-2xl font-bold tracking-tight">NP-Next Operations</CardTitle>
            <CardDescription className="text-xs">
              Fullstack Newspage automation & multi-distributor operational control
            </CardDescription>
          </CardHeader>
          <form onSubmit={handleLogin}>
            <CardContent className="space-y-4 text-xs">
              {error && (
                <Alert variant="destructive">
                  <AlertDescription className="text-xs">{error}</AlertDescription>
                </Alert>
              )}

              <div className="space-y-1.5">
                <label className="font-semibold text-foreground" htmlFor="email">
                  Operator / Superuser Email
                </label>
                <div className="relative">
                  <Mail className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground pointer-events-none" />
                  <Input
                    id="email"
                    type="email"
                    placeholder="operator@np-next.internal"
                    className="pl-9 text-xs"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="font-semibold text-foreground" htmlFor="password">
                  Account Password
                </label>
                <div className="relative">
                  <Lock className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground pointer-events-none" />
                  <Input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    placeholder="••••••••••••"
                    className="pl-9 pr-9 text-xs font-mono"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-2.5 text-muted-foreground hover:text-foreground cursor-pointer"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between pt-1">
                <label className="flex items-center gap-2 cursor-pointer text-muted-foreground hover:text-foreground">
                  <Checkbox
                    checked={rememberMe}
                    onCheckedChange={(checked) => setRememberMe(Boolean(checked))}
                  />
                  <span className="text-xs">Remember this device</span>
                </label>
                <span className="text-[11px] text-muted-foreground font-mono">Protected Session</span>
              </div>

              <div className="space-y-1.5 pt-1">
                <div className="flex items-center justify-between">
                  <label className="font-semibold text-foreground">
                    Role Profile Switch
                  </label>
                  <span className="text-[10px] text-muted-foreground font-mono">Dev Simulator</span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <Button
                    type="button"
                    variant={role === "SUPERUSER" ? "default" : "outline"}
                    size="sm"
                    onClick={() => {
                      setRole("SUPERUSER");
                      setEmail("superuser@np-next.internal");
                    }}
                    className="w-full text-xs font-semibold h-8"
                  >
                    <Shield className="mr-1.5 h-3.5 w-3.5" /> SUPERUSER
                  </Button>
                  <Button
                    type="button"
                    variant={role === "OPERATOR" ? "default" : "outline"}
                    size="sm"
                    onClick={() => {
                      setRole("OPERATOR");
                      setEmail("operator1@np-next.internal");
                    }}
                    className="w-full text-xs font-semibold h-8"
                  >
                    <ShieldCheck className="mr-1.5 h-3.5 w-3.5" /> OPERATOR
                  </Button>
                </div>
              </div>
            </CardContent>
            <CardFooter className="pt-2 pb-5">
              <StatefulButton
                type="submit"
                status={btnStatus}
                idleText="Sign In to Platform"
                loadingText="Authenticating Credentials..."
                successText="Authenticated"
                errorText="Authentication Failed"
                icon={<ArrowRight className="h-4 w-4" />}
                className="w-full font-semibold h-9 text-xs"
              />
            </CardFooter>
          </form>
        </Card>

        {/* Security Notice Card */}
        <div className="p-3 border border-border/40 bg-card/60 rounded-none text-[11px] text-muted-foreground flex items-center justify-between">
          <div className="flex items-center gap-2">
            <KeyRound className="h-3.5 w-3.5 text-primary shrink-0" />
            <span>Encrypted Supabase Auth & JWT Sessions</span>
          </div>
          <Badge variant="outline" className="font-mono text-[9px]">v1.0-ENTERPRISE</Badge>
        </div>
      </div>
    </BackgroundRippleEffect>
  );
}
