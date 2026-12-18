"use client";

import { useEffect, useState } from "react";

import { api } from "@/lib/api";
import { setVisibleInterval } from "@/lib/polling";

// Polls /api/intercept/pending every 5 s (only while the tab is visible) and
// returns how many approval requests are still waiting for an operator.
export function usePendingApprovals(): number {
  const [count, setCount] = useState(0);
  useEffect(() => {
    let live = true;
    async function poll() {
      try {
        const list = await api.interceptPending();
        if (live) setCount(list.length);
      } catch {
        /* a failed poll keeps the last count */
      }
    }
    void poll();
    const stop = setVisibleInterval(poll, 5000);
    return () => {
      live = false;
      stop();
    };
  }, []);
  return count;
}
