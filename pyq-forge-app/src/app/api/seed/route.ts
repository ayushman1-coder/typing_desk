import { connection } from "next/server";
import { spawn } from "node:child_process";
import { json } from "@/lib/http";
import { sql } from "@/lib/db";
import { assertSameOrigin } from "@/lib/guest";

const MIN_COMPLETE_QUESTIONS = 30000;
const MIN_COMPLETE_PAPERS = 190;
const MIN_COMPLETE_CHAPTERS = 90;

async function status() {
  const [questions, papers, chapters, state] = await Promise.all([
    sql<{ c: number }>(`select count(*)::int as c from questions`),
    sql<{ c: number }>(`select count(*)::int as c from exam_papers`),
    sql<{ c: number }>(`select count(*)::int as c from chapters`),
    sql<{ phase: string; paper_idx: number; chapter_idx: number }>(
      `select phase, paper_idx, chapter_idx from seed_state where id=1`,
    ).catch(() => [] as { phase: string; paper_idx: number; chapter_idx: number }[]),
  ]);
  const counts = {
    questions: questions[0]?.c ?? 0,
    papers: papers[0]?.c ?? 0,
    chapters: chapters[0]?.c ?? 0,
  };
  const incomplete =
    counts.questions < MIN_COMPLETE_QUESTIONS ||
    counts.papers < MIN_COMPLETE_PAPERS ||
    counts.chapters < MIN_COMPLETE_CHAPTERS;
  return {
    incomplete,
    ...counts,
    state: state[0] ?? null,
  };
}

export async function GET() {
  await connection();
  try {
    return json({ ok: true, ...(await status()) });
  } catch (err) {
    return json(
      { ok: false, error: err instanceof Error ? err.message : String(err) },
      { status: 500 },
    );
  }
}

export async function POST(req: Request) {
  await connection();
  if (!assertSameOrigin(req)) {
    return json({ error: "Forbidden" }, { status: 403 });
  }
  try {
    const before = await status();
    if (!before.incomplete) {
      return json({ ok: true, ran: false, reason: "already complete", ...before });
    }

    const code = await new Promise<number>((resolve, reject) => {
      const child = spawn(
        process.execPath,
        ["scripts/seed.mjs"],
        {
          cwd: process.cwd(),
          env: {
            ...process.env,
            SEED_TIME_BUDGET_MS: process.env.SEED_TIME_BUDGET_MS || "12000",
          },
          stdio: ["ignore", "pipe", "pipe"],
        },
      );
      let stderr = "";
      child.stderr.on("data", (d) => {
        stderr += String(d);
      });
      child.stdout.on("data", (d) => {
        console.log(String(d).trimEnd());
      });
      child.on("error", reject);
      child.on("exit", (c) => {
        if (c && c !== 0) {
          console.error("seed chunk stderr", stderr.slice(0, 2000));
        }
        resolve(c ?? 1);
      });
    });

    const after = await status();
    return json({
      ok: code === 0,
      ran: true,
      exitCode: code,
      ...after,
    });
  } catch (err) {
    return json(
      { ok: false, error: err instanceof Error ? err.message : String(err) },
      { status: 500 },
    );
  }
}
