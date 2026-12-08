import { sqlOne } from "@/lib/db";
import { json, jsonError } from "@/lib/http";

export async function GET(
  _req: Request,
  ctx: { params: Promise<{ id: string }> },
) {
  const { id } = await ctx.params;
  const paper = await sqlOne<{
    id: string;
    exam: string;
    year: number;
    exam_date: string | null;
    shift: number | null;
    session_label: string | null;
    question_count: number;
    source_page_url: string | null;
    source_pdf_url: string | null;
  }>(
    `select id, exam, year, exam_date::text as exam_date, shift, session_label,
            question_count, source_page_url, source_pdf_url
     from exam_papers where id=$1`,
    [id],
  );
  if (!paper) return jsonError("Paper not found", 404);

  const countRow = await sqlOne<{ c: number }>(
    `select count(*)::int as c from questions where paper_id=$1`,
    [id],
  );

  return json({
    paper: {
      ...paper,
      live_question_count: countRow?.c ?? 0,
    },
  });
}
