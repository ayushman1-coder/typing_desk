"use client";

import { useEffect, useRef, useState } from "react";

type SeedStatus = {
  incomplete?: boolean;
  questions?: number;
  papers?: number;
  chapters?: number;
};

export function SeedBootstrap() {
  const [status, setStatus] = useState<SeedStatus | null>(null);
  const busy = useRef(false);

  useEffect(() => {
    let cancelled = false;

    async function tick() {
      if (busy.current || cancelled) return;
      busy.current = true;
      try {
        const health = await fetch("/api/health", { cache: "no-store" });
        const h = (await health.json().catch(() => ({}))) as SeedStatus & {
          incomplete?: boolean;
        };
        if (cancelled) return;
        if (!h.incomplete) {
          setStatus(null);
          return;
        }
        setStatus(h);
        const res = await fetch("/api/seed", {
          method: "POST",
          headers: { "content-type": "application/json" },
        });
        const body = (await res.json().catch(() => ({}))) as SeedStatus & {
          incomplete?: boolean;
        };
        if (cancelled) return;
        setStatus(body);
        if (body.incomplete) {
          window.setTimeout(() => {
            busy.current = false;
            void tick();
          }, 400);
          return;
        }
        // Reload lists once the bank is complete.
        window.location.reload();
      } catch {
        if (!cancelled) {
          window.setTimeout(() => {
            busy.current = false;
            void tick();
          }, 2000);
          return;
        }
      }
      busy.current = false;
    }

    void tick();
    return () => {
      cancelled = true;
    };
  }, []);

  if (!status?.incomplete) return null;

  return (
    <div className="border-b border-amber-500/40 bg-amber-500/10 px-4 py-2 text-center text-sm text-amber-950 dark:text-amber-100">
      Loading question bank into the live database… {status.questions ?? 0}{" "}
      questions · {status.papers ?? 0} papers · {status.chapters ?? 0} chapters.
      Keep this tab open until it finishes.
    </div>
  );
}
