import { json, notFound } from '../../../../../lib/pyq/http'
import { sql } from '../../../../../lib/db'

export const dynamic = 'force-dynamic'

type Row = Record<string, unknown>

export async function GET(
  _request: Request,
  ctx: { params: Promise<{ paperId: string }> },
) {
  const { paperId } = await ctx.params

  const papers = await sql<Row>(
    `select id, exam, year, exam_date::text as exam_date, session_label, shift,
            question_count, source_page_url, source_pdf_url
     from exam_papers where id = $1`,
    [paperId],
  )
  const p = papers[0]
  if (!p) return notFound('paper_not_found')

  const questions = await sql<Row>(
    `select id, subject_id, chapter_id, paper_id, q_no, section, type,
            stem_latex, marks, negative_marks, year, shift, session_label,
            exam_date::text as exam_date
     from questions where paper_id = $1
     order by q_no nulls last, id`,
    [paperId],
  )

  const schemes = await sql<Row>(
    `select id, paper_id as "paperId", question_type as "questionType",
            marks, negative_marks as "negativeMarks", notes
     from marking_schemes where paper_id = $1`,
    [paperId],
  )

  return json({
    paper: {
      id: String(p.id),
      exam: String(p.exam || 'jee-main'),
      year: Number(p.year),
      examDate: p.exam_date == null ? null : String(p.exam_date),
      sessionLabel: p.session_label == null ? null : String(p.session_label),
      shift: p.shift == null ? null : Number(p.shift),
      questionCount: Number(p.question_count || 0),
      sourcePageUrl:
        p.source_page_url == null ? null : String(p.source_page_url),
      sourcePdfUrl: p.source_pdf_url == null ? null : String(p.source_pdf_url),
    },
    questions: questions.map((q) => ({
      id: String(q.id),
      subjectId: String(q.subject_id),
      chapterId: q.chapter_id == null ? null : String(q.chapter_id),
      paperId: q.paper_id == null ? null : String(q.paper_id),
      qNo: q.q_no == null ? null : Number(q.q_no),
      section: q.section == null ? null : String(q.section),
      type: String(q.type),
      stemLatex: String(q.stem_latex || ''),
      marks: q.marks == null ? null : Number(q.marks),
      negativeMarks:
        q.negative_marks == null ? null : Number(q.negative_marks),
      year: q.year == null ? null : Number(q.year),
      shift: q.shift == null ? null : Number(q.shift),
      sessionLabel: q.session_label == null ? null : String(q.session_label),
      examDate: q.exam_date == null ? null : String(q.exam_date),
      options: [],
      assets: [],
    })),
    markingSchemes: schemes,
  })
}
