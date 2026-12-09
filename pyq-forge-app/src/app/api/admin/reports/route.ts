import { sql } from "@/lib/db";
import { getOptionalGuestId } from "@/lib/guest";
import { json, requireSameOrigin } from "@/lib/http";

/**
 * List question reports filed by the current guest only.
 * Never returns guest IDs or other visitors' reports.
 */
export async function GET(req: Request) {
  const forbidden = requireSameOrigin(req);
  if (forbidden) return forbidden;

  const guestId = await getOptionalGuestId();
  if (!guestId) return json({ reports: [] });
  const sp = new URL(req.url).searchParams;
  const status = sp.get("status")?.trim() || "open";
  const limit = Math.min(Math.max(Number(sp.get("limit") ?? 100) || 100, 1), 100);
  const offset = Math.max(Number(sp.get("offset") ?? 0) || 0, 0);

  const params: unknown[] = [guestId];
  let statusClause = "where qr.guest_id = $1";
  if (status !== "all") {
    params.push(status);
    statusClause += ` and qr.status = $${params.length}`;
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
    subject_id: string | null;
    chapter_name: string | null;
    year: number | null;
  }>(
    `select qr.id, qr.question_id, qr.category, qr.details, qr.status,
            qr.created_at::text as created_at,
            q.subject_id, c.name as chapter_name, q.year
     from question_reports qr
     left join questions q on q.id = qr.question_id
     left join chapters c on c.id = q.chapter_id
     ${statusClause}
     order by qr.created_at desc
     limit $${limIdx} offset $${offIdx}`,
    params,
  );

  return json({
    reports: rows.map((r) => ({
      id: r.id,
      questionId: r.question_id,
      category: r.category,
      details: r.details,
      status: r.status,
      createdAt: r.created_at,
      subjectId: r.subject_id,
      chapterName: r.chapter_name,
      year: r.year,
    })),
  });
}
