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
        const peek = await fetch("/api/guest", { credentials: "include" });
        const peekData = (await peek.json().catch(() => ({}))) as { id?: string | null };
        if (cancelled) return;
        if (peekData.id) {
          setGuestId(peekData.id);
          return;
        }
        const res = await fetch("/api/guest", {
          method: "POST",
          credentials: "include",
          headers: { "content-type": "application/json" },
        });
        const data = (await res.json().catch(() => ({}))) as { id?: string | null };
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
