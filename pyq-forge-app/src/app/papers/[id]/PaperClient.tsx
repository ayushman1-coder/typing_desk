"use client";


import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";

export default function PaperClient() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [paper, setPaper] = useState<any>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch(`/api/papers/${id}`, { credentials: "include" })
      .then((r) => r.json())
      .then(setPaper);
  }, [id]);

  async function start(mode: "practice" | "test") {
    setBusy(true);
    setError(null);
    const p = paper?.paper;
    const title = p
      ? `JEE Main ${p.year}${p.exam_date ? ` · ${p.exam_date}` : ""}${p.shift != null ? ` · Shift ${p.shift}` : ""}`
      : id;
    const res = await fetch("/api/attempts", {
      method: "POST",
      headers: { "content-type": "application/json" },
      credentials: "include",
      body: JSON.stringify({
        mode,
        sourceType: "paper",
        title,
        paperId: id,
        durationSeconds: mode === "test" ? 3 * 60 * 60 : null,
        order: "q_no",
      }),
    });
    const data = await res.json();
    setBusy(false);
    if (!res.ok) {
      setError(data.error || "Could not start attempt");
      return;
    }
    router.push(`/attempt/${data.attempt.id}`);
  }

  if (!paper?.paper) return <p className="text-muted">Loading paper…</p>;
  if (paper.error) return <p className="text-danger">{paper.error}</p>;
  const p = paper.paper;

  return (
    <div className="space-y-4">
      <Link href={`/years/${p.year}`} className="text-sm text-brand">
        ← {p.year}
      </Link>
      <div className="panel max-w-3xl space-y-4 rounded-xl p-6">
        <h1 className="font-[family-name:var(--font-source-serif)] text-3xl font-semibold">
          JEE Main {p.year}
        </h1>
        <p className="text-muted">
          {p.session_label || "—"} · {p.exam_date || "—"} · Shift {p.shift ?? "—"} ·{" "}
          {p.live_question_count ?? p.question_count} questions
        </p>
        <div className="flex flex-wrap gap-3">
          <button
            className="btn btn-primary"
            disabled={busy}
            onClick={() => start("practice")}
            type="button"
          >
            Practice Mode
          </button>
          <button
            className="btn btn-secondary"
            disabled={busy}
            onClick={() => start("test")}
            type="button"
          >
            Test Mode (exam)
          </button>
        </div>
        {error ? <p className="text-sm text-danger">{error}</p> : null}
        <p className="text-sm text-muted">
          Practice shows answers immediately. Test Mode hides answers until submission and uses a
          countdown timer.
        </p>
      </div>
    </div>
  );
}
