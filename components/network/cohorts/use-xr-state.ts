"use client";

// The class's headset state from /api/network/xr/state: headsets out with
// learners, free headsets, jobs, and who signed the headset agreement. Used by
// the Headsets tab (every 4 s, 2 s while a job runs) and the Learners tab (now
// and then). Changing pollMs takes effect at once.

import { useCallback, useEffect, useState } from "react";
import type { XrState } from "@/lib/network/xr";

export function useXrState(orgId: string, classId: string, { pollMs, enabled = true }: { pollMs: number; enabled?: boolean }) {
  const [state, setState] = useState<XrState | null>(null);
  const [offline, setOffline] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await fetch(`/api/network/xr/state?org=${encodeURIComponent(orgId)}&class=${encodeURIComponent(classId)}`, {
        cache: "no-store",
      });
      if (!res.ok) throw new Error(String(res.status));
      setState((await res.json()) as XrState);
      setOffline(false);
    } catch {
      setOffline(true);
    }
  }, [orgId, classId]);

  useEffect(() => {
    if (!enabled) return;
    load();
    const timer = window.setInterval(() => {
      if (!document.hidden) load();
    }, pollMs);
    return () => window.clearInterval(timer);
  }, [load, pollMs, enabled]);

  return { state, offline, reload: load };
}
