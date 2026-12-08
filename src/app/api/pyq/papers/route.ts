import { sql } from '../../../../lib/db'
import { json } from '../../../../lib/pyq/http'

export const dynamic = 'force-dynamic'

export async function GET(request: Request) {
  const yearParam = new URL(request.url).searchParams.get('year')
  try {
    if (yearParam) {
      const year = Number(yearParam)
      if (!Number.isFinite(year)) return json({ papers: [] })
      const papers = await sql(
        `select id, exam, year, exam_date::text as "examDate", session_label as "sessionLabel",
                shift, question_count as "questionCount",
                source_page_url as "sourcePageUrl", source_pdf_url as "sourcePdfUrl"
         from exam_papers where year = $1
         order by session_label nulls last, exam_date nulls last, shift nulls last`,
        [year],
      )
      return json({ papers })
    }
    const papers = await sql(
      `select id, exam, year, exam_date::text as "examDate", session_label as "sessionLabel",
              shift, question_count as "questionCount",
              source_page_url as "sourcePageUrl", source_pdf_url as "sourcePdfUrl"
       from exam_papers
       order by year desc, session_label nulls last, exam_date nulls last, shift nulls last`,
    )
    return json({ papers })
  } catch {
    return json({ papers: [] })
  }
}
