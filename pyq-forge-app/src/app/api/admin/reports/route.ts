import { sql } from "@/lib/db";
import { json } from "@/lib/http";

/** V1: list open question reports. No auth yet; does not expose other guests' attempts. */
export async function GET(req: Request) {
  const sp = new URL(req.url).searchParams;
  const status = sp.get("status")?.trim() || "open";
  const limit = Math.min(Math.max(Number(sp.get("limit") ?? 100) || 100, 1), 500);
  const offset = Math.max(Number(sp.get("offset") ?? 0) || 0, 0);

  const params: unknown[] = [];
  let statusClause = "";
  if (status !== "all") {
    params.push(status);
    statusClause = `where qr.status = $${params.length}`;
  }
  params.push(limit);
  const limIdx = params.length;
  params.push(offset);
  const offIdx = params.length;

  const rows = await sql<{
    id: string;
    question_id: string;
    category: string;
    details: string | null;
    status: string;
    created_at: string;
    guest_id: string;
    subject_id: string | null;
    chapter_name: string | null;
    year: number | null;
  }>(
    `select qr.id, qr.question_id, qr.category, qr.details, qr.status,
            qr.created_at::text as created_at, qr.guest_id,
            q.subject_id, c.name as chapter_name, q.year
     from question_reports qr
     left join questions q on q.id = qr.question_id
     left join chapters c on c.id = q.chapter_id
     ${statusClause}
     order by qr.created_at desc
     limit $${limIdx} offset $${offIdx}`,
    params,
  );

  // Do not expose attempt data; guest_id is kept for triage only in V1.
  return json({
    reports: rows.map((r) => ({
      id: r.id,
      questionId: r.question_id,
      category: r.category,
      details: r.details,
      status: r.status,
      createdAt: r.created_at,
      guestId: r.guest_id,
      subjectId: r.subject_id,
      chapterName: r.chapter_name,
      year: r.year,
    })),
  });
}
