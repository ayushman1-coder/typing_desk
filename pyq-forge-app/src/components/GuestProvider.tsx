"use client";

import { createContext, useContext, useEffect, useState } from "react";

const GuestCtx = createContext<{ guestId: string | null; ready: boolean }>({
  guestId: null,
  ready: false,
});

export function GuestProvider({ children }: { children: React.ReactNode }) {
  const [guestId, setGuestId] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/guest", { credentials: "include" });
        const data = await res.json();
        if (!cancelled) setGuestId(data.id || null);
      } catch {
        if (!cancelled) setGuestId(null);
      } finally {
        if (!cancelled) setReady(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);
  return <GuestCtx.Provider value={{ guestId, ready }}>{children}</GuestCtx.Provider>;
}

export function useGuest() {
  return useContext(GuestCtx);
}
