"use client";


import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { FilterPanel } from "@/components/FilterPanel";

export default function ChapterClient() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [title, setTitle] = useState(id);
  const [count, setCount] = useState<number | null>(null);
  const [years, setYears] = useState<string[]>([]);
  const [yearOptions, setYearOptions] = useState<string[]>([]);
  const [n, setN] = useState(20);
  const [onlyIncorrect, setOnlyIncorrect] = useState(false);
  const [onlyUnattempted, setOnlyUnattempted] = useState(false);
  const [bookmarked, setBookmarked] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/meta/filters", { credentials: "include" })
      .then((r) => r.json())
      .then((d) => {
        setYearOptions((d.years || []).map((y: number) => String(y)));
        const ch = (d.chapters || []).find((c: any) => c.id === id);
        if (ch?.name) setTitle(ch.name);
      });
  }, [id]);

  useEffect(() => {
    const sp = new URLSearchParams({ chapters: id });
    if (years.length) sp.set("years", years.join(","));
    if (onlyIncorrect) sp.set("incorrect", "1");
    if (onlyUnattempted) sp.set("unattempted", "1");
    if (bookmarked) sp.set("bookmarked", "1");
    fetch(`/api/questions/count?${sp}`, { credentials: "include" })
      .then((r) => r.json())
      .then((d) => setCount(d.count ?? 0));
  }, [id, years, onlyIncorrect, onlyUnattempted, bookmarked]);

  async function start(mode: "practice" | "test") {
    setBusy(true);
    setError(null);
    const res = await fetch("/api/attempts", {
      method: "POST",
      headers: { "content-type": "application/json" },
      credentials: "include",
      body: JSON.stringify({
        mode,
        sourceType: "chapter",
        title: `Chapter · ${title}`,
        count: n,
        order: "random",
        durationSeconds: mode === "test" ? Math.max(n * 2 * 60, 600) : null,
        filter: {
          chapterIds: [id],
          years: years.length ? years.map(Number) : undefined,
          onlyIncorrectForGuest: onlyIncorrect || undefined,
          onlyUnattemptedForGuest: onlyUnattempted || undefined,
          bookmarkedGuestId: bookmarked || undefined,
        },
      }),
    });
    const data = await res.json();
    setBusy(false);
    if (!res.ok) {
      setError(data.error || "Could not create practice set");
      return;
    }
    router.push(`/attempt/${data.attempt.id}`);
  }

  return (
    <div className="space-y-4">
      <Link href="/chapters" className="text-sm text-brand">
        ← Chapters
      </Link>
      <div className="panel max-w-3xl space-y-4 rounded-xl p-6">
        <h1 className="font-[family-name:var(--font-source-serif)] text-3xl font-semibold">
          {title}
        </h1>
        <p className="text-muted">
          Matching questions: <strong>{count ?? "…"}</strong>
        </p>
        <label className="block text-sm">
          Number of questions
          <input
            type="number"
            min={1}
            max={100}
            value={n}
            onChange={(e) => setN(Number(e.target.value))}
            className="mt-1 w-full rounded-md border border-border bg-elevated px-3 py-2"
          />
        </label>
        <FilterPanel
          title="Years (optional)"
          options={yearOptions.map((y) => ({ value: y, label: y }))}
          selected={years}
          onChange={setYears}
        />
        <div className="flex flex-wrap gap-4 text-sm">
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={onlyIncorrect}
              onChange={(e) => setOnlyIncorrect(e.target.checked)}
            />{" "}
            Only incorrect
          </label>
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={onlyUnattempted}
              onChange={(e) => setOnlyUnattempted(e.target.checked)}
            />{" "}
            Only unattempted
          </label>
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={bookmarked}
              onChange={(e) => setBookmarked(e.target.checked)}
            />{" "}
            Bookmarked
          </label>
        </div>
        <div className="flex gap-3">
          <button
            className="btn btn-primary"
            disabled={busy || !count}
            onClick={() => start("practice")}
            type="button"
          >
            Practice
          </button>
          <button
            className="btn btn-secondary"
            disabled={busy || !count}
            onClick={() => start("test")}
            type="button"
          >
            Timed test
          </button>
        </div>
        {error ? <p className="text-sm text-danger">{error}</p> : null}
      </div>
    </div>
  );
}
