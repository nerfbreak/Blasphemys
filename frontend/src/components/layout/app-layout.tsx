"use client";

import React from "react";
import { AppSidebar } from "./sidebar";
import { Header } from "./header";
import { SidebarProvider, SidebarInset } from "@/components/ui/sidebar";
import { useAuth } from "@/lib/auth-context";
import { Spinner } from "@/components/ui/spinner";

interface AppLayoutProps {
  children: React.ReactNode;
  sseConnected?: boolean;
}

export function AppLayout({ children, sseConnected }: AppLayoutProps) {
  const { isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="flex min-h-screen w-full items-center justify-center bg-background text-muted-foreground">
        <div className="flex flex-col items-center gap-2">
          <Spinner className="size-6 text-primary" />
          <span className="text-xs">Loading application...</span>
        </div>
      </div>
    );
  }

  return (
    <SidebarProvider defaultOpen={true}>
      <AppSidebar />
      <SidebarInset>
        <Header sseConnected={sseConnected} />
        <main className="flex-1 p-4 md:p-6 lg:p-8 max-w-7xl w-full mx-auto space-y-6">
          {children}
        </main>
      </SidebarInset>
    </SidebarProvider>
  );
}
