import { connection } from "next/server";
import { json } from "@/lib/http";
import { sql } from "@/lib/db";
import { existsSync, statSync } from "node:fs";
import path from "node:path";

export async function GET() {
  await connection();
  try {
    const bankPath = path.join(process.cwd(), "seed", "bank.json.gz");
    const bankBytes = existsSync(bankPath) ? statSync(bankPath).size : 0;
    const questions = await sql<{ c: number }>(`select count(*)::int as c from questions`);
    const papers = await sql<{ c: number }>(`select count(*)::int as c from exam_papers`);
    const chapters = await sql<{ c: number }>(`select count(*)::int as c from chapters`);
    return json({
      ok: true,
      hasDatabaseUrl: Boolean(process.env.DATABASE_URL?.trim()),
      bankBytes,
      questions: questions[0]?.c ?? 0,
      papers: papers[0]?.c ?? 0,
      chapters: chapters[0]?.c ?? 0,
      incomplete:
        (questions[0]?.c ?? 0) < 30000 ||
        (papers[0]?.c ?? 0) < 190 ||
        (chapters[0]?.c ?? 0) < 90,
    });
  } catch (err) {
    return json(
      {
        ok: false,
        hasDatabaseUrl: Boolean(process.env.DATABASE_URL?.trim()),
        error: err instanceof Error ? err.message : String(err),
      },
      { status: 500 },
    );
  }
}
