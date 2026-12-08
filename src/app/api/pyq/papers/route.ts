import { sql } from '../../../../lib/db'
import { paperChronoKey } from '../../../../lib/pyq/format'
import { json } from '../../../../lib/pyq/http'

export const dynamic = 'force-dynamic'

type PaperRow = {
  id: string
  exam: string
  year: number
  examDate: string | null
  sessionLabel: string | null
  shift: number | null
  questionCount: number
  sourcePageUrl: string | null
  sourcePdfUrl: string | null
}

export async function GET(request: Request) {
  const yearParam = new URL(request.url).searchParams.get('year')
  try {
    if (yearParam) {
      const year = Number(yearParam)
      if (!Number.isFinite(year)) return json({ papers: [] })
      const papers = await sql<PaperRow>(
        `select id, exam, year, exam_date::text as "examDate", session_label as "sessionLabel",
                shift, question_count as "questionCount",
                source_page_url as "sourcePageUrl", source_pdf_url as "sourcePdfUrl"
         from exam_papers where year = $1`,
        [year],
      )
      papers.sort((a, b) =>
        paperChronoKey(a).localeCompare(paperChronoKey(b)),
      )
      return json({ papers })
    }
    const papers = await sql<PaperRow>(
      `select id, exam, year, exam_date::text as "examDate", session_label as "sessionLabel",
              shift, question_count as "questionCount",
              source_page_url as "sourcePageUrl", source_pdf_url as "sourcePdfUrl"
       from exam_papers`,
    )
    papers.sort((a, b) => {
      if (a.year !== b.year) return b.year - a.year
      return paperChronoKey(a).localeCompare(paperChronoKey(b))
    })
    return json({ papers })
  } catch {
    return json({ papers: [] })
  }
}
