import { json } from "@/lib/http";
import { sql } from "@/lib/db";

export async function GET() {
  try {
    const rows = await sql<{ c: number }>(`select count(*)::int as c from questions`);
    const papers = await sql<{ c: number }>(`select count(*)::int as c from exam_papers`);
    const chapters = await sql<{ c: number }>(`select count(*)::int as c from chapters`);
    return json({
      ok: true,
      hasDatabaseUrl: Boolean(process.env.DATABASE_URL?.trim()),
      questions: rows[0]?.c ?? 0,
      papers: papers[0]?.c ?? 0,
      chapters: chapters[0]?.c ?? 0,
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
