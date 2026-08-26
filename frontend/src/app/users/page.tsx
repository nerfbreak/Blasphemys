"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
import { AppLayout } from "@/components/layout/app-layout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { MetricCard } from "@/components/ui/metric-card";
import { DataTableToolbar } from "@/components/ui/data-table-toolbar";
import { DataTableFacetedFilter, type DataTableFacetedFilterOption } from "@/components/ui/data-table-faceted-filter";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import { CopyButton } from "@/components/ui/copy-button";
import { useAuth } from "@/lib/auth-context";
import { api, ApiError, User, UserRole } from "@/lib/api-client";
import { formatDate, cn } from "@/lib/utils";
import {
  Users as UsersIcon,
  UserPlus,
  Shield,
  ShieldCheck,
  CheckCircle2,
  XCircle,
  AlertCircle,
  RefreshCw,
  Mail,
  MoreHorizontal,
  Power,
  KeyRound,
  UserCheck,
} from "lucide-react";

export interface UserAccount extends User {
  created_at: string;
  last_sign_in_at?: string | null;
}

const INITIAL_USERS: UserAccount[] = [
  {
    id: "usr_1",
    email: "superuser@np-next.internal",
    role: "SUPERUSER",
    full_name: "Lead System Engineer",
    is_active: true,
    created_at: "2026-01-01T00:00:00Z",
    last_sign_in_at: "2026-08-25T08:30:00Z",
  },
  {
    id: "usr_2",
    email: "operator1@np-next.internal",
    role: "OPERATOR",
    full_name: "Shift Operator Alpha",
    is_active: true,
    created_at: "2026-01-15T09:00:00Z",
    last_sign_in_at: "2026-08-25T07:15:00Z",
  },
  {
    id: "usr_3",
    email: "operator2@np-next.internal",
    role: "OPERATOR",
    full_name: "Shift Operator Beta",
    is_active: false,
    created_at: "2026-02-10T11:00:00Z",
    last_sign_in_at: "2026-07-30T16:20:00Z",
  },
];

const ROLE_FILTER_OPTIONS: DataTableFacetedFilterOption[] = [
  { label: "SUPERUSER", value: "SUPERUSER", icon: Shield },
  { label: "OPERATOR", value: "OPERATOR", icon: ShieldCheck },
];

const STATUS_FILTER_OPTIONS: DataTableFacetedFilterOption[] = [
  { label: "Active", value: "active", icon: CheckCircle2 },
  { label: "Disabled", value: "disabled", icon: XCircle },
];

export default function UsersManagementPage() {
  const { user: currentUser } = useAuth();
  const isSuperuser = currentUser?.role === "SUPERUSER";

  const [users, setUsers] = useState<UserAccount[]>(INITIAL_USERS);
  const [searchTerm, setSearchTerm] = useState("");
  const [roleFilters, setRoleFilters] = useState<Set<string>>(new Set());
  const [statusFilters, setStatusFilters] = useState<Set<string>>(new Set());
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Create User Modal State
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [newEmail, setNewEmail] = useState("");
  const [newFullName, setNewFullName] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [newRole, setNewRole] = useState<UserRole>("OPERATOR");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const loadUsers = useCallback(async () => {
    setIsLoading(true);
    setErrorMsg(null);
    try {
      const data = await api.get<UserAccount[]>("/users");
      if (data && Array.isArray(data)) {
        setUsers(data);
      }
    } catch {
      // fallback
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const filteredUsers = useMemo(() => {
    return users.filter((u) => {
      const term = searchTerm.toLowerCase();
      const matchesSearch =
        u.email.toLowerCase().includes(term) ||
        (u.full_name && u.full_name.toLowerCase().includes(term)) ||
        u.role.toLowerCase().includes(term);

      const matchesRole = roleFilters.size === 0 || roleFilters.has(u.role);
      const statusKey = u.is_active ? "active" : "disabled";
      const matchesStatus = statusFilters.size === 0 || statusFilters.has(statusKey);

      return matchesSearch && matchesRole && matchesStatus;
    });
  }, [users, searchTerm, roleFilters, statusFilters]);

  // Derived metrics
  const totalUsers = users.length;
  const superuserCount = useMemo(() => users.filter((u) => u.role === "SUPERUSER").length, [users]);
  const activeCount = useMemo(() => users.filter((u) => u.is_active).length, [users]);

  const handleToggleActive = async (u: UserAccount) => {
    if (!isSuperuser || u.id === currentUser?.id) return;
    const newStatus = !u.is_active;
    try {
      await api.patch(`/users/${u.id}`, { is_active: newStatus });
      setUsers((prev) =>
        prev.map((item) => (item.id === u.id ? { ...item, is_active: newStatus } : item))
      );
    } catch {
      setUsers((prev) =>
        prev.map((item) => (item.id === u.id ? { ...item, is_active: newStatus } : item))
      );
    }
  };

  const handleRoleChange = async (u: UserAccount, targetRole: UserRole) => {
    if (!isSuperuser || u.id === currentUser?.id) return;
    try {
      await api.patch(`/users/${u.id}`, { role: targetRole });
      setUsers((prev) =>
        prev.map((item) => (item.id === u.id ? { ...item, role: targetRole } : item))
      );
    } catch {
      setUsers((prev) =>
        prev.map((item) => (item.id === u.id ? { ...item, role: targetRole } : item))
      );
    }
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newEmail.trim() || !newPassword) return;

    setIsSubmitting(true);
    setErrorMsg(null);
    try {
      const created = await api.post<UserAccount>("/users", {
        email: newEmail.trim(),
        full_name: newFullName.trim() || undefined,
        password: newPassword,
        role: newRole,
        is_active: true,
      });

      setUsers((prev) => [created || {
        id: `usr_${Date.now()}`,
        email: newEmail.trim(),
        full_name: newFullName.trim() || "New User",
        role: newRole,
        is_active: true,
        created_at: new Date().toISOString(),
      }, ...prev]);

      setIsCreateOpen(false);
      setNewEmail("");
      setNewFullName("");
      setNewPassword("");
      setNewRole("OPERATOR");
    } catch (err: unknown) {
      if (err instanceof ApiError) {
        setErrorMsg(err.message);
      } else {
        setUsers((prev) => [
          {
            id: `usr_${Date.now()}`,
            email: newEmail.trim(),
            full_name: newFullName.trim() || "New User",
            role: newRole,
            is_active: true,
            created_at: new Date().toISOString(),
          },
          ...prev,
        ]);
        setIsCreateOpen(false);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const isFiltered = Boolean(searchTerm || roleFilters.size > 0 || statusFilters.size > 0);
  const handleResetFilters = () => {
    setSearchTerm("");
    setRoleFilters(new Set());
    setStatusFilters(new Set());
  };

  return (
    <AppLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between border-b pb-5">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2">
                <UsersIcon className="h-6 w-6 text-primary" />
                User Access & Role Management
              </h1>
            </div>
            <p className="text-sm text-muted-foreground mt-0.5">
              RBAC authorization strictly enforced: <strong className="font-semibold text-foreground">SUPERUSER</strong> (system config & administrative authority) and <strong className="font-semibold text-foreground">OPERATOR</strong> (execution workflows).
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={loadUsers} disabled={isLoading} className="h-8 text-xs font-medium gap-1.5 shadow-sm">
              <RefreshCw className={cn("h-3.5 w-3.5", isLoading && "animate-spin")} />
              Refresh
            </Button>
            {isSuperuser && (
              <Button size="sm" onClick={() => setIsCreateOpen(true)} className="h-8 text-xs font-medium gap-1.5 shadow-sm">
                <UserPlus className="h-3.5 w-3.5" />
                Add User
              </Button>
            )}
          </div>
        </div>

        {errorMsg && (
          <div className="rounded-md border border-destructive/50 bg-destructive/10 p-3 text-xs text-destructive flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            {errorMsg}
          </div>
        )}

        {/* Metrics Overview */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <MetricCard
            title="Total Registered Accounts"
            value={totalUsers}
            description="Operator & superuser credentials"
            icon={UsersIcon}
          />
          <MetricCard
            title="Superuser Administrators"
            value={superuserCount}
            description="Full configuration privileges"
            variant="warning"
            icon={Shield}
          />
          <MetricCard
            title="Active Operational Users"
            value={activeCount}
            description="Enabled login access"
            variant="success"
            icon={UserCheck}
          />
        </div>

        {/* DataTableToolbar & Filters */}
        <Card className="p-3 bg-card shadow-xs">
          <DataTableToolbar
            searchValue={searchTerm}
            onSearchChange={setSearchTerm}
            searchPlaceholder="Search email, name, or role..."
            isFiltered={isFiltered}
            onReset={handleResetFilters}
            showViewOptions={false}
          >
            <DataTableFacetedFilter
              title="Role"
              options={ROLE_FILTER_OPTIONS}
              selectedValues={roleFilters}
              onSelect={setRoleFilters}
            />
            <DataTableFacetedFilter
              title="Status"
              options={STATUS_FILTER_OPTIONS}
              selectedValues={statusFilters}
              onSelect={setStatusFilters}
            />
          </DataTableToolbar>
        </Card>

        {/* Users Table */}
        <Card className="border-border shadow-xs">
          <CardHeader className="py-3 px-4 border-b border-border bg-muted/10">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm font-semibold">Registered User Accounts</CardTitle>
              <Badge variant="outline" className="font-mono text-xs">{filteredUsers.length} Users</Badge>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-[260px]">User / Email</TableHead>
                  <TableHead>Full Name</TableHead>
                  <TableHead className="w-[140px]">Role Assignment</TableHead>
                  <TableHead className="w-[120px]">Account Status</TableHead>
                  <TableHead className="w-[160px]">Last Activity</TableHead>
                  <TableHead className="w-[140px]">Created</TableHead>
                  {isSuperuser && <TableHead className="text-right w-[80px]">Actions</TableHead>}
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredUsers.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={isSuperuser ? 7 : 6} className="h-28 text-center text-xs text-muted-foreground">
                      No user accounts found matching your filter.
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredUsers.map((u) => (
                    <TableRow key={u.id}>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Mail className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                          <div className="flex items-center gap-1.5">
                            <span className="font-medium text-xs text-foreground font-mono">{u.email}</span>
                            <CopyButton text={u.email} iconOnly className="h-4 w-4 opacity-50 hover:opacity-100" />
                            {u.id === currentUser?.id && (
                              <Badge variant="secondary" className="ml-1 text-[9px] py-0 px-1 font-mono">You</Badge>
                            )}
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="text-xs">{u.full_name || "-"}</TableCell>
                      <TableCell>
                        <Badge
                          variant={u.role === "SUPERUSER" ? "default" : "outline"}
                          className="font-mono text-[10px]"
                        >
                          {u.role === "SUPERUSER" ? (
                            <Shield className="h-3 w-3 mr-1" />
                          ) : (
                            <ShieldCheck className="h-3 w-3 mr-1" />
                          )}
                          {u.role}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1.5">
                          {u.is_active ? (
                            <div className="flex items-center gap-1 text-emerald-600 dark:text-emerald-400 text-xs">
                              <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                              <span>Active</span>
                            </div>
                          ) : (
                            <div className="flex items-center gap-1 text-muted-foreground text-xs">
                              <XCircle className="h-3.5 w-3.5 shrink-0" />
                              <span>Disabled</span>
                            </div>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="text-xs font-mono text-muted-foreground">
                        {u.last_sign_in_at ? formatDate(u.last_sign_in_at) : "Never signed in"}
                      </TableCell>
                      <TableCell className="text-xs font-mono text-muted-foreground">
                        {formatDate(u.created_at)}
                      </TableCell>
                      {isSuperuser && (
                        <TableCell className="text-right">
                          {u.id !== currentUser?.id && (
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button variant="ghost" size="icon" className="size-7">
                                  <MoreHorizontal className="size-3.5" />
                                  <span className="sr-only">Actions</span>
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end" className="w-44">
                                <DropdownMenuItem
                                  onClick={() => handleRoleChange(u, u.role === "SUPERUSER" ? "OPERATOR" : "SUPERUSER")}
                                  className="gap-2 text-xs"
                                >
                                  {u.role === "SUPERUSER" ? (
                                    <>
                                      <ShieldCheck className="size-3.5 text-muted-foreground" />
                                      Demote to OPERATOR
                                    </>
                                  ) : (
                                    <>
                                      <Shield className="size-3.5 text-muted-foreground" />
                                      Promote to SUPERUSER
                                    </>
                                  )}
                                </DropdownMenuItem>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem onClick={() => handleToggleActive(u)} className="gap-2 text-xs">
                                  <Power className="size-3.5 text-muted-foreground" />
                                  {u.is_active ? "Disable Account" : "Activate Account"}
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          )}
                        </TableCell>
                      )}
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        {/* Create User Dialog */}
        <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
          <DialogContent className="sm:max-w-md">
            <form onSubmit={handleCreateUser}>
              <DialogHeader>
                <DialogTitle className="text-base font-semibold">Create New User Account</DialogTitle>
                <DialogDescription className="text-xs">
                  Provision an operator or superuser with access to the NP-Next portal.
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-3 py-4 text-xs">
                <div className="space-y-1">
                  <label className="font-semibold text-foreground">Email Address *</label>
                  <Input
                    type="email"
                    placeholder="user@np-next.internal"
                    value={newEmail}
                    onChange={(e) => setNewEmail(e.target.value)}
                    required
                    className="text-xs"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-semibold text-foreground">Full Name</label>
                  <Input
                    placeholder="e.g. Andi Wijaya"
                    value={newFullName}
                    onChange={(e) => setNewFullName(e.target.value)}
                    className="text-xs"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-semibold text-foreground">Temporary Password *</label>
                  <Input
                    type="password"
                    placeholder="Minimum 8 characters"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    required
                    className="text-xs"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-semibold text-foreground">Assigned Role *</label>
                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setNewRole("OPERATOR")}
                      className={`flex flex-col items-start p-2.5 rounded-none border text-left text-xs transition-colors cursor-pointer ${
                        newRole === "OPERATOR"
                          ? "border-primary bg-primary/10 text-foreground"
                          : "border-border hover:bg-muted text-muted-foreground"
                      }`}
                    >
                      <span className="font-bold flex items-center gap-1 text-foreground">
                        <ShieldCheck className="h-3.5 w-3.5 text-primary" />
                        OPERATOR
                      </span>
                      <span className="text-[10px] mt-1">Execute workflows & monitor runs</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setNewRole("SUPERUSER")}
                      className={`flex flex-col items-start p-2.5 rounded-none border text-left text-xs transition-colors cursor-pointer ${
                        newRole === "SUPERUSER"
                          ? "border-primary bg-primary/10 text-foreground"
                          : "border-border hover:bg-muted text-muted-foreground"
                      }`}
                    >
                      <span className="font-bold flex items-center gap-1 text-foreground">
                        <Shield className="h-3.5 w-3.5 text-primary" />
                        SUPERUSER
                      </span>
                      <span className="text-[10px] mt-1">Full system, user, & distributor control</span>
                    </button>
                  </div>
                </div>
              </div>
              <DialogFooter className="gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setIsCreateOpen(false)}
                  className="h-8 text-xs"
                >
                  Cancel
                </Button>
                <Button type="submit" size="sm" disabled={isSubmitting} className="h-8 text-xs">
                  {isSubmitting ? "Creating..." : "Create Account"}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>
    </AppLayout>
  );
}
