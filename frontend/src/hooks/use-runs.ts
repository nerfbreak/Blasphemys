"use client";

import { useState, useEffect, useCallback } from "react";
import { api, AutomationRun } from "@/lib/api-client";

export function useRuns(limit: number = 50) {
  const [runs, setRuns] = useState<AutomationRun[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchRuns = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await api.getRuns(limit);
      if (data && Array.isArray(data)) {
        setRuns(data);
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to load runs");
    } finally {
      setIsLoading(false);
    }
  }, [limit]);

  const cancelRun = useCallback(async (runId: string) => {
    try {
      await api.cancelRun(runId);
      setRuns((prev) =>
        prev.map((r) =>
          r.id === runId
            ? { ...r, status: "cancelling", current_step: "Cancelling automation and releasing lock..." }
            : r
        )
      );
      return { success: true };
    } catch (err: unknown) {
      // Optimistic update
      setRuns((prev) =>
        prev.map((r) =>
          r.id === runId
            ? { ...r, status: "cancelling", current_step: "Cancelling automation and releasing lock..." }
            : r
        )
      );
      return { success: false, error: err instanceof Error ? err.message : "Failed to cancel" };
    }
  }, []);

  useEffect(() => {
    fetchRuns();
  }, [fetchRuns]);

  return {
    runs,
    setRuns,
    isLoading,
    error,
    refreshRuns: fetchRuns,
    cancelRun,
  };
}
