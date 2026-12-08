"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { EmptyState } from "@/components/EmptyState";

export default function ChaptersPage() {
  const [subjects, setSubjects] = useState<string[]>([]);
  const [subject, setSubject] = useState("physics");
  const [chapters, setChapters] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/meta/filters", { credentials: "include" })
      .then((r) => r.json())
      .then((d) => {
        const list = d.subjects || ["physics", "chemistry", "mathematics"];
        setSubjects(list);
        if (list.length && !list.includes(subject)) setSubject(list[0]);
      });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!subject) return;
    setLoading(true);
    fetch(`/api/meta/chapters?subject=${encodeURIComponent(subject)}`, {
      credentials: "include",
    })
      .then((r) => r.json())
      .then((d) => setChapters(d.chapters || []))
      .finally(() => setLoading(false));
  }, [subject]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-[family-name:var(--font-source-serif)] text-3xl font-semibold">
          Chapter-wise Practice
        </h1>
        <p className="mt-1 text-muted">Filter by subject and open a chapter practice set.</p>
      </div>
      <div className="flex flex-wrap gap-2">
        {(subjects.length ? subjects : ["physics", "chemistry", "mathematics"]).map((s) => (
          <button
            key={s}
            className={`btn capitalize ${subject === s ? "btn-primary" : "btn-secondary"}`}
            onClick={() => setSubject(s)}
            type="button"
          >
            {s}
          </button>
        ))}
      </div>
      {loading ? (
        <p className="text-muted">Loading chapters…</p>
      ) : !chapters.length ? (
        <EmptyState title="No chapters" body="Import PYQ data to populate chapter lists." />
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {chapters.map((c) => (
            <Link
              key={c.id}
              href={`/chapters/${c.id}`}
              className="panel rounded-xl p-4 transition hover:-translate-y-0.5"
            >
              <div className="font-semibold">{c.name}</div>
              <div className="mt-1 text-sm text-muted">
                {c.questionCount ?? c.question_count ?? 0} questions
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
