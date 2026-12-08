import { nanoid } from 'nanoid'
import { sql } from './db'
import { assetPublicUrl, paperChronoKey, paperSessionLabel } from './format'
import { scoreAnswer } from './marking'
import type {
  AttemptQuestion,
  AttemptSummary,
  ChapterStatRow,
  ChapterSummary,
  DailyActivityRow,
  DashboardStats,
  ExamPaper,
  PaperTreeYear,
  Question,
  QuestionFilters,
  QuestionType,
  SubjectChapters,
  SubjectStatRow,
} from './types'

type Row = Record<string, unknown>

export async function ensureGuest(guestId: string): Promise<{ id: string }> {
  const id = String(guestId || '').trim()
  if (!id) throw new Error('guest_id_required')
  await sql(
    `insert into guest_users (id, last_seen_at)
     values ($1, now())
     on conflict (id) do update set last_seen_at = now()`,
    [id],
  )
  return { id }
}

export async function listYears(): Promise<
  { year: number; paperCount: number; questionCount: number }[]
> {
  const rows = await sql<Row>(
    `select year,
            count(*)::int as paper_count,
            coalesce(sum(question_count), 0)::int as question_count
     from exam_papers
     group by year
     order by year desc`,
  )
  return rows.map((r) => ({
    year: Number(r.year),
    paperCount: Number(r.paper_count),
    questionCount: Number(r.question_count),
  }))
}

export async function listPaperTree(): Promise<PaperTreeYear[]> {
  const rows = await sql<Row>(
    `select id, year, exam_date::text as exam_date, session_label, shift, question_count
     from exam_papers`,
  )
  rows.sort((a, b) => {
    const ya = Number(a.year)
    const yb = Number(b.year)
    if (ya !== yb) return yb - ya
    return paperChronoKey({
      id: String(a.id),
      examDate: a.exam_date == null ? null : String(a.exam_date),
      shift: a.shift == null ? null : Number(a.shift),
      year: ya,
    }).localeCompare(
      paperChronoKey({
        id: String(b.id),
        examDate: b.exam_date == null ? null : String(b.exam_date),
        shift: b.shift == null ? null : Number(b.shift),
        year: yb,
      }),
    )
  })
  const years = new Map<number, PaperTreeYear>()
  for (const r of rows) {
    const year = Number(r.year)
    let y = years.get(year)
    if (!y) {
      y = { year, sessions: [], questionCount: 0, paperCount: 0 }
      years.set(year, y)
    }
    const sessionLabel = paperSessionLabel({
      id: String(r.id),
      sessionLabel: r.session_label == null ? null : String(r.session_label),
      examDate: r.exam_date == null ? null : String(r.exam_date),
    })
    let session = y.sessions.find((s) => s.sessionLabel === sessionLabel)
    if (!session) {
      session = {
        sessionLabel,
        dates: [],
        questionCount: 0,
        paperCount: 0,
      }
      y.sessions.push(session)
    }
    const examDate = r.exam_date == null ? null : String(r.exam_date)
    let dateNode = session.dates.find((d) => d.examDate === examDate)
    if (!dateNode) {
      dateNode = {
        examDate,
        shifts: [],
        questionCount: 0,
        paperCount: 0,
      }
      session.dates.push(dateNode)
    }
    const qCount = Number(r.question_count || 0)
    dateNode.shifts.push({
      paperId: String(r.id),
      shift: r.shift == null ? null : Number(r.shift),
      questionCount: qCount,
    })
    dateNode.questionCount += qCount
    dateNode.paperCount += 1
    session.questionCount += qCount
    session.paperCount += 1
    y.questionCount += qCount
    y.paperCount += 1
  }
  return [...years.values()]
}

export async function listSubjectsChapters(): Promise<SubjectChapters[]> {
  const subjects = await sql<Row>(`select id, name from subjects order by name`)
  const chapters = await sql<Row>(
    `select c.id, c.subject_id, c.slug, c.name,
            (select count(*)::int from questions q where q.chapter_id = c.id) as question_count
     from chapters c
     order by c.subject_id, c.name`,
  )
  const topics = await sql<Row>(
    `select id, chapter_id, slug, name from topics order by name`,
  )
  const topicsByChapter = new Map<string, { id: string; name: string; slug: string }[]>()
  for (const t of topics) {
    const cid = String(t.chapter_id)
    const list = topicsByChapter.get(cid) ?? []
    list.push({ id: String(t.id), name: String(t.name), slug: String(t.slug) })
    topicsByChapter.set(cid, list)
  }
  return subjects.map((s) => {
    const sid = String(s.id)
    const chaps: ChapterSummary[] = chapters
      .filter((c) => String(c.subject_id) === sid)
      .map((c) => ({
        id: String(c.id),
        subjectId: String(c.subject_id),
        slug: String(c.slug),
        name: String(c.name),
        questionCount: Number(c.question_count || 0),
        topics: topicsByChapter.get(String(c.id)) ?? [],
      }))
    return { id: sid, name: String(s.name), chapters: chaps }
  })
}

export async function getPaper(paperId: string): Promise<{
  paper: ExamPaper
  questions: Question[]
} | null> {
  const papers = await sql<Row>(
    `select id, exam, year, exam_date::text as exam_date, session_label, shift,
            question_count, source_page_url, source_pdf_url
     from exam_papers where id = $1`,
    [paperId],
  )
  if (!papers[0]) return null
  const p = papers[0]
  const ids = await sql<Row>(
    `select id from questions where paper_id = $1 order by q_no nulls last, id`,
    [paperId],
  )
  const questions: Question[] = []
  for (const row of ids) {
    const q = await getQuestion(String(row.id), { includeAnswer: false })
    if (q) questions.push(q)
  }
  return {
    paper: mapPaper(p),
    questions,
  }
}

export async function getChapter(chapterId: string): Promise<{
  chapter: ChapterSummary
  questions: Question[]
} | null> {
  const rows = await sql<Row>(
    `select c.id, c.subject_id, c.slug, c.name,
            (select count(*)::int from questions q where q.chapter_id = c.id) as question_count
     from chapters c where c.id = $1`,
    [chapterId],
  )
  if (!rows[0]) return null
  const c = rows[0]
  // Lightweight list for chapter browse (full stems load in practice/test).
  const list = await sql<Row>(
    `select id, subject_id, chapter_id, paper_id, q_no, section, type, stem_latex,
            marks, negative_marks, difficulty, year, shift, session_label,
            exam_date::text as exam_date
     from questions
     where chapter_id = $1
     order by year desc nulls last, q_no nulls last, id`,
    [chapterId],
  )
  const questions: Question[] = list.map((q) => ({
    id: String(q.id),
    subjectId: String(q.subject_id),
    chapterId: q.chapter_id == null ? null : String(q.chapter_id),
    paperId: q.paper_id == null ? null : String(q.paper_id),
    qNo: q.q_no == null ? null : Number(q.q_no),
    section: q.section == null ? null : String(q.section),
    type: q.type as Question['type'],
    stemLatex: String(q.stem_latex || ''),
    marks: q.marks == null ? null : Number(q.marks),
    negativeMarks: q.negative_marks == null ? null : Number(q.negative_marks),
    difficulty: (q.difficulty as Question['difficulty']) || null,
    year: q.year == null ? null : Number(q.year),
    shift: q.shift == null ? null : Number(q.shift),
    sessionLabel: q.session_label == null ? null : String(q.session_label),
    examDate: q.exam_date == null ? null : String(q.exam_date),
    options: [],
    assets: [],
  }))
  return {
    chapter: {
      id: String(c.id),
      subjectId: String(c.subject_id),
      slug: String(c.slug),
      name: String(c.name),
      questionCount: Number(c.question_count || 0),
    },
    questions,
  }
}

export async function getQuestion(
  id: string,
  opts: { includeAnswer?: boolean } = {},
): Promise<Question | null> {
  const rows = await sql<Row>(
    `select * from questions where id = $1`,
    [id],
  )
  if (!rows[0]) return null
  const q = rows[0]
  const options = await sql<Row>(
    `select o.label, o.latex, a.url as asset_url, a.path as asset_path
     from question_options o
     left join assets a on a.id = o.asset_id
     where o.question_id = $1
     order by o.label`,
    [id],
  )
  const assets = await sql<Row>(
    `select a.id, a.path, a.url, a.kind, a.alt, qa.role, qa.position
     from question_assets qa
     join assets a on a.id = qa.asset_id
     where qa.question_id = $1
     order by qa.position, a.path`,
    [id],
  )
  const chapters = await sql<Row>(
    `select c.id, c.name, c.subject_id
     from question_chapters qc
     join chapters c on c.id = qc.chapter_id
     where qc.question_id = $1`,
    [id],
  )
  const topics = await sql<Row>(
    `select t.id, t.name
     from question_topics qt
     join topics t on t.id = qt.topic_id
     where qt.question_id = $1`,
    [id],
  )

  const base: Question = {
    id: String(q.id),
    subjectId: String(q.subject_id),
    chapterId: q.chapter_id == null ? null : String(q.chapter_id),
    paperId: q.paper_id == null ? null : String(q.paper_id),
    qNo: q.q_no == null ? null : Number(q.q_no),
    section: q.section == null ? null : String(q.section),
    type: String(q.type) as QuestionType,
    stemLatex: String(q.stem_latex || ''),
    marks: q.marks == null ? null : Number(q.marks),
    negativeMarks: q.negative_marks == null ? null : Number(q.negative_marks),
    difficulty: (q.difficulty as Question['difficulty']) ?? null,
    year: q.year == null ? null : Number(q.year),
    shift: q.shift == null ? null : Number(q.shift),
    sessionLabel: q.session_label == null ? null : String(q.session_label),
    examDate: q.exam_date == null ? null : String(q.exam_date),
    options: options.map((o) => ({
      label: String(o.label),
      latex: o.latex == null ? null : String(o.latex),
      assetUrl: assetPublicUrl(
        o.asset_url == null ? null : String(o.asset_url),
        o.asset_path == null ? null : String(o.asset_path),
      ),
    })),
    assets: assets.map((a) => ({
      id: String(a.id),
      path: String(a.path),
      url: assetPublicUrl(
        a.url == null ? null : String(a.url),
        String(a.path),
      ),
      kind: String(a.kind),
      role: String(a.role),
      position: Number(a.position || 0),
      alt: a.alt == null ? null : String(a.alt),
    })),
    chapters: chapters.map((c) => ({
      id: String(c.id),
      name: String(c.name),
      subjectId: String(c.subject_id),
    })),
    topics: topics.map((t) => ({
      id: String(t.id),
      name: String(t.name),
    })),
  }

  if (opts.includeAnswer) {
    base.correctOption =
      q.correct_option == null ? null : String(q.correct_option)
    base.correctValue = q.correct_value == null ? null : String(q.correct_value)
    base.valueTolerance =
      q.value_tolerance == null ? null : Number(q.value_tolerance)
    base.solutionLatex =
      q.solution_latex == null ? null : String(q.solution_latex)
    base.solutionStatus = String(q.solution_status || 'pending')
  }

  return base
}

export async function searchQuestions(input: {
  q: string
  subject?: string
  chapterId?: string
  year?: number
  limit?: number
}): Promise<Question[]> {
  const term = String(input.q || '').trim()
  if (!term) return []
  const limit = Math.min(Math.max(Number(input.limit ?? 30), 1), 100)
  const params: unknown[] = [`%${term}%`]
  const clauses = [`search_text ilike $1`]
  if (input.subject) {
    params.push(input.subject)
    clauses.push(`subject_id = $${params.length}`)
  }
  if (input.chapterId) {
    params.push(input.chapterId)
    clauses.push(`chapter_id = $${params.length}`)
  }
  if (input.year != null && Number.isFinite(input.year)) {
    params.push(input.year)
    clauses.push(`year = $${params.length}`)
  }
  params.push(limit)
  const rows = await sql<Row>(
    `select id from questions
     where ${clauses.join(' and ')}
     order by year desc nulls last, id
     limit $${params.length}`,
    params,
  )
  const out: Question[] = []
  for (const row of rows) {
    const q = await getQuestion(String(row.id), { includeAnswer: false })
    if (q) out.push(q)
  }
  return out
}

function buildFilterWhere(filters: QuestionFilters): {
  clauses: string[]
  params: unknown[]
} {
  const clauses: string[] = ['1=1']
  const params: unknown[] = []

  const addAny = (column: string, values: unknown[] | undefined) => {
    if (!values || values.length === 0) return
    params.push(values)
    clauses.push(`${column} = any($${params.length})`)
  }

  addAny('year', filters.years)
  addAny('session_label', filters.sessions)
  addAny('exam_date', filters.dates)
  addAny('shift', filters.shifts)
  addAny('subject_id', filters.subjects)
  addAny('type', filters.types)
  // Difficulty is mostly null in the imported bank — only apply when set.
  addAny('difficulty', filters.difficulties)

  if (filters.paperId) {
    params.push(filters.paperId)
    clauses.push(`paper_id = $${params.length}`)
  }

  if (filters.chapterIds && filters.chapterIds.length > 0) {
    params.push(filters.chapterIds)
    clauses.push(
      `(chapter_id = any($${params.length}) or exists (
         select 1 from question_chapters qc
         where qc.question_id = questions.id and qc.chapter_id = any($${params.length})
       ))`,
    )
  }

  if (filters.topicIds && filters.topicIds.length > 0) {
    params.push(filters.topicIds)
    clauses.push(
      `exists (
         select 1 from question_topics qt
         where qt.question_id = questions.id and qt.topic_id = any($${params.length})
       )`,
    )
  }

  return { clauses, params }
}

export async function countFilteredQuestions(
  filters: QuestionFilters,
): Promise<number> {
  const { clauses, params } = buildFilterWhere(filters)
  const rows = await sql<Row>(
    `select count(*)::int as n from questions where ${clauses.join(' and ')}`,
    params,
  )
  return Number(rows[0]?.n || 0)
}

export async function filterQuestionIds(
  filters: QuestionFilters,
): Promise<string[]> {
  const { clauses, params } = buildFilterWhere(filters)

  const limit =
    filters.limit != null
      ? Math.min(Math.max(Number(filters.limit), 1), 90)
      : 90
  const offset =
    filters.offset != null ? Math.max(Number(filters.offset), 0) : 0

  let query = `select id from questions where ${clauses.join(' and ')} order by year desc nulls last, q_no nulls last, id`
  if (limit != null) {
    params.push(limit)
    query += ` limit $${params.length}`
    params.push(offset)
    query += ` offset $${params.length}`
  }

  const rows = await sql<Row>(query, params)
  return rows.map((r) => String(r.id))
}

export async function createAttempt(input: {
  guestId: string
  mode: 'practice' | 'test'
  sourceType: AttemptSummary['sourceType']
  title: string
  paperId?: string | null
  filters?: QuestionFilters
  questionIds?: string[]
  durationSec?: number | null
}): Promise<AttemptSummary> {
  await ensureGuest(input.guestId)
  let questionIds = input.questionIds?.filter(Boolean) ?? []
  if (questionIds.length === 0 && input.paperId) {
    const rows = await sql<Row>(
      `select id from questions where paper_id = $1 order by q_no nulls last, id`,
      [input.paperId],
    )
    questionIds = rows.map((r) => String(r.id))
  }
  if (questionIds.length === 0 && input.filters) {
    const filters = {
      ...input.filters,
      limit: Math.min(Number(input.filters.limit ?? 90), 90),
    }
    questionIds = await filterQuestionIds(filters)
  }
  if (questionIds.length === 0) {
    throw new Error('no_questions')
  }
  // Hard cap every attempt size (papers already ~90).
  questionIds = questionIds.slice(0, 90)

  const attemptId = nanoid()
  const filters = input.filters ?? {}
  await sql(
    `insert into test_attempts (
       id, guest_id, mode, source_type, title, paper_id, filters, question_ids,
       duration_sec, total_questions, unattempted_count, max_marks
     ) values ($1,$2,$3,$4,$5,$6,$7::jsonb,$8,$9,$10,$10,$11)`,
    [
      attemptId,
      input.guestId,
      input.mode,
      input.sourceType,
      input.title,
      input.paperId ?? null,
      JSON.stringify(filters),
      questionIds,
      input.durationSec ?? null,
      questionIds.length,
      questionIds.length * 4,
    ],
  )

  for (let i = 0; i < questionIds.length; i++) {
    await sql(
      `insert into attempt_questions (id, attempt_id, question_id, order_index)
       values ($1,$2,$3,$4)`,
      [nanoid(), attemptId, questionIds[i], i],
    )
  }

  const attempt = await getAttempt(attemptId, input.guestId)
  if (!attempt) throw new Error('attempt_create_failed')
  return attempt
}

export async function getAttempt(
  attemptId: string,
  guestId?: string,
): Promise<AttemptSummary | null> {
  const params: unknown[] = [attemptId]
  let extra = ''
  if (guestId) {
    params.push(guestId)
    extra = ` and guest_id = $2`
  }
  const rows = await sql<Row>(
    `select * from test_attempts where id = $1${extra}`,
    params,
  )
  if (!rows[0]) return null
  return mapAttempt(rows[0])
}

export async function getAttemptQuestions(
  attemptId: string,
  opts: { includeAnswers?: boolean } = {},
): Promise<AttemptQuestion[]> {
  const rows = await sql<Row>(
    `select * from attempt_questions
     where attempt_id = $1
     order by order_index`,
    [attemptId],
  )
  const out: AttemptQuestion[] = []
  for (const r of rows) {
    const question = await getQuestion(String(r.question_id), {
      includeAnswer: !!opts.includeAnswers,
    })
    out.push({
      id: String(r.id),
      attemptId: String(r.attempt_id),
      questionId: String(r.question_id),
      orderIndex: Number(r.order_index),
      selectedOption: r.selected_option == null ? null : String(r.selected_option),
      numericalResponse:
        r.numerical_response == null ? null : String(r.numerical_response),
      isCorrect: r.is_correct == null ? null : Boolean(r.is_correct),
      marksAwarded: r.marks_awarded == null ? null : Number(r.marks_awarded),
      status: r.status as AttemptQuestion['status'],
      activeSeconds: Number(r.active_seconds || 0),
      question: question ?? undefined,
    })
  }
  return out
}

export async function saveAttemptResponse(input: {
  attemptId: string
  guestId: string
  questionId: string
  selectedOption?: string | null
  numericalResponse?: string | null
  status?: AttemptQuestion['status']
  deltaSeconds?: number
}): Promise<AttemptQuestion | null> {
  const attempt = await getAttempt(input.attemptId, input.guestId)
  if (!attempt || attempt.status !== 'in_progress') return null

  const delta = Math.max(0, Math.min(Number(input.deltaSeconds ?? 0), 600))
  const hasOption = input.selectedOption !== undefined
  const hasNumerical = input.numericalResponse !== undefined
  const optionValue =
    input.selectedOption != null && String(input.selectedOption).trim() !== ''
      ? String(input.selectedOption)
      : null
  const numericalValue =
    input.numericalResponse != null &&
    String(input.numericalResponse).trim() !== ''
      ? String(input.numericalResponse)
      : null
  const rows = await sql<Row>(
    `update attempt_questions set
       selected_option = case when $4::boolean then $5 else selected_option end,
       numerical_response = case when $6::boolean then $7 else numerical_response end,
       status = coalesce($8, status),
       active_seconds = active_seconds + $9,
       first_seen_at = coalesce(first_seen_at, now()),
       last_active_at = now(),
       answered_at = case
         when ($4::boolean and $5 is not null) or ($6::boolean and $7 is not null)
           then now()
         else answered_at
       end
     where attempt_id = $1 and question_id = $2
       and exists (
         select 1 from test_attempts ta
         where ta.id = $1 and ta.guest_id = $3 and ta.status = 'in_progress'
       )
     returning *`,
    [
      input.attemptId,
      input.questionId,
      input.guestId,
      hasOption,
      optionValue,
      hasNumerical,
      numericalValue,
      input.status ?? null,
      delta,
    ],
  )
  if (!rows[0]) return null

  if (delta > 0) {
    await sql(
      `update test_attempts set total_active_sec = total_active_sec + $2
       where id = $1 and guest_id = $3`,
      [input.attemptId, delta, input.guestId],
    )
  }

  // Practice mode: grade immediately so the UI can show correct/incorrect.
  if (attempt.mode === 'practice' && (hasOption || hasNumerical)) {
    const qRows = await sql<Row>(
      `select type, correct_option, correct_value, value_tolerance, marks, negative_marks
       from questions where id = $1`,
      [input.questionId],
    )
    const q = qRows[0]
    if (q) {
      const scored = scoreAnswer({
        type: String(q.type) as QuestionType,
        correct_option: q.correct_option as string | null,
        correct_value: q.correct_value as string | null,
        value_tolerance: q.value_tolerance as number | null,
        selected_option: optionValue,
        numerical_response: numericalValue,
        marks: q.marks as number | null,
        negative_marks: q.negative_marks as number | null,
      })
      await sql(
        `update attempt_questions
         set is_correct = $3, marks_awarded = $4
         where attempt_id = $1 and question_id = $2`,
        [
          input.attemptId,
          input.questionId,
          scored.isCorrect,
          scored.marksAwarded,
        ],
      )
      rows[0].is_correct = scored.isCorrect
      rows[0].marks_awarded = scored.marksAwarded
    }
  }

  const r = rows[0]
  return {
    id: String(r.id),
    attemptId: String(r.attempt_id),
    questionId: String(r.question_id),
    orderIndex: Number(r.order_index),
    selectedOption: r.selected_option == null ? null : String(r.selected_option),
    numericalResponse:
      r.numerical_response == null ? null : String(r.numerical_response),
    isCorrect: r.is_correct == null ? null : Boolean(r.is_correct),
    marksAwarded: r.marks_awarded == null ? null : Number(r.marks_awarded),
    status: r.status as AttemptQuestion['status'],
    activeSeconds: Number(r.active_seconds || 0),
  }
}

export async function submitAttempt(
  attemptId: string,
  guestId: string,
): Promise<AttemptSummary | null> {
  const attempt = await getAttempt(attemptId, guestId)
  if (!attempt) return null
  if (attempt.status === 'submitted') return attempt

  const aqRows = await sql<Row>(
    `select aq.*, q.type, q.correct_option, q.correct_value, q.value_tolerance,
            q.marks, q.negative_marks, q.subject_id, q.chapter_id
     from attempt_questions aq
     join questions q on q.id = aq.question_id
     where aq.attempt_id = $1
     order by aq.order_index`,
    [attemptId],
  )

  let correct = 0
  let incorrect = 0
  let attempted = 0
  let marksObtained = 0
  let maxMarks = 0
  const bySubject: Record<
    string,
    { correct: number; incorrect: number; attempted: number; marks: number }
  > = {}

  for (const row of aqRows) {
    const marks = Number(row.marks ?? 4)
    maxMarks += marks
    const selected = row.selected_option
    const numerical = row.numerical_response
    const answered =
      (selected != null && String(selected).trim() !== '') ||
      (numerical != null && String(numerical).trim() !== '')

    let isCorrect = false
    let marksAwarded = 0
    if (answered) {
      attempted += 1
      const scored = scoreAnswer({
        type: String(row.type),
        correct_option:
          row.correct_option == null ? null : String(row.correct_option),
        correct_value:
          row.correct_value == null ? null : String(row.correct_value),
        value_tolerance:
          row.value_tolerance == null ? null : Number(row.value_tolerance),
        selected_option: selected == null ? null : String(selected),
        numerical_response: numerical == null ? null : String(numerical),
        marks,
        negative_marks:
          row.negative_marks == null ? null : Number(row.negative_marks),
      })
      isCorrect = scored.isCorrect
      marksAwarded = scored.marksAwarded
      if (isCorrect) correct += 1
      else incorrect += 1
    }
    marksObtained += marksAwarded

    await sql(
      `update attempt_questions
       set is_correct = $3, marks_awarded = $4,
           status = case
             when status = 'not_visited' and $5 then 'not_answered'
             when status = 'not_visited' then 'answered'
             else status
           end
       where attempt_id = $1 and question_id = $2`,
      [
        attemptId,
        String(row.question_id),
        answered ? isCorrect : null,
        answered ? marksAwarded : 0,
        !answered,
      ],
    )

    const sid = String(row.subject_id || 'unknown')
    bySubject[sid] ??= { correct: 0, incorrect: 0, attempted: 0, marks: 0 }
    if (answered) {
      bySubject[sid].attempted += 1
      bySubject[sid].marks += marksAwarded
      if (isCorrect) bySubject[sid].correct += 1
      else bySubject[sid].incorrect += 1
    }
  }

  const unattempted = aqRows.length - attempted
  const accuracy = attempted > 0 ? correct / attempted : 0
  const report = {
    bySubject,
    correct,
    incorrect,
    unattempted,
    attempted,
    marksObtained,
    maxMarks,
    accuracy,
  }

  await sql(
    `update test_attempts set
       status = 'submitted',
       submitted_at = now(),
       attempted_count = $3,
       correct_count = $4,
       incorrect_count = $5,
       unattempted_count = $6,
       marks_obtained = $7,
       max_marks = $8,
       accuracy = $9,
       report_json = $10::jsonb
     where id = $1 and guest_id = $2`,
    [
      attemptId,
      guestId,
      attempted,
      correct,
      incorrect,
      unattempted,
      marksObtained,
      maxMarks,
      accuracy,
      JSON.stringify(report),
    ],
  )

  const totalActive = Number(attempt.totalActiveSec || 0)
  const practiceSec = attempt.mode === 'practice' ? totalActive : 0
  const testSec = attempt.mode === 'test' ? totalActive : 0
  await sql(
    `insert into daily_activity (
       guest_id, activity_date, questions_solved, correct_count, incorrect_count,
       practice_seconds, test_seconds, tests_completed
     ) values ($1, current_date, $2, $3, $4, $5, $6, 1)
     on conflict (guest_id, activity_date) do update set
       questions_solved = daily_activity.questions_solved + excluded.questions_solved,
       correct_count = daily_activity.correct_count + excluded.correct_count,
       incorrect_count = daily_activity.incorrect_count + excluded.incorrect_count,
       practice_seconds = daily_activity.practice_seconds + excluded.practice_seconds,
       test_seconds = daily_activity.test_seconds + excluded.test_seconds,
       tests_completed = daily_activity.tests_completed + excluded.tests_completed`,
    [guestId, attempted, correct, incorrect, practiceSec, testSec],
  )

  return getAttempt(attemptId, guestId)
}

export async function listAttempts(
  guestId: string,
  limit = 50,
): Promise<AttemptSummary[]> {
  const rows = await sql<Row>(
    `select * from test_attempts
     where guest_id = $1
     order by started_at desc
     limit $2`,
    [guestId, Math.min(limit, 100)],
  )
  return rows.map(mapAttempt)
}

export async function dashboardStats(guestId: string): Promise<DashboardStats> {
  const [agg] = await sql<Row>(
    `select
       coalesce(sum(attempted_count),0)::int as total_attempted,
       coalesce(sum(correct_count),0)::int as total_correct,
       coalesce(sum(incorrect_count),0)::int as total_incorrect,
       coalesce(sum(case when status='submitted' then 1 else 0 end),0)::int as tests_completed,
       coalesce(sum(case when mode='practice' then total_active_sec else 0 end),0)::int as practice_seconds,
       coalesce(sum(case when mode='test' then total_active_sec else 0 end),0)::int as test_seconds
     from test_attempts where guest_id = $1`,
    [guestId],
  )
  const [bm] = await sql<Row>(
    `select count(*)::int as c from bookmarks where guest_id = $1`,
    [guestId],
  )
  const streak = await streakDays(guestId)
  const attempted = Number(agg?.total_attempted || 0)
  const correct = Number(agg?.total_correct || 0)
  return {
    totalAttempted: attempted,
    totalCorrect: correct,
    totalIncorrect: Number(agg?.total_incorrect || 0),
    accuracy: attempted > 0 ? correct / attempted : 0,
    testsCompleted: Number(agg?.tests_completed || 0),
    practiceSeconds: Number(agg?.practice_seconds || 0),
    testSeconds: Number(agg?.test_seconds || 0),
    streak,
    bookmarks: Number(bm?.c || 0),
  }
}

export async function subjectStats(guestId: string): Promise<SubjectStatRow[]> {
  const rows = await sql<Row>(
    `select q.subject_id,
            count(*) filter (where aq.is_correct is not null)::int as attempted,
            count(*) filter (where aq.is_correct = true)::int as correct,
            count(*) filter (where aq.is_correct = false)::int as incorrect,
            coalesce(avg(aq.active_seconds) filter (where aq.is_correct is not null), 0)::float as avg_seconds
     from attempt_questions aq
     join test_attempts ta on ta.id = aq.attempt_id
     join questions q on q.id = aq.question_id
     where ta.guest_id = $1 and ta.status = 'submitted'
     group by q.subject_id
     order by q.subject_id`,
    [guestId],
  )
  return rows.map((r) => {
    const attempted = Number(r.attempted || 0)
    const correct = Number(r.correct || 0)
    return {
      subjectId: String(r.subject_id),
      attempted,
      correct,
      incorrect: Number(r.incorrect || 0),
      accuracy: attempted > 0 ? correct / attempted : 0,
      avgSeconds: Number(r.avg_seconds || 0),
    }
  })
}

export async function chapterStats(guestId: string): Promise<ChapterStatRow[]> {
  const rows = await sql<Row>(
    `select q.chapter_id, c.name as chapter_name, c.subject_id,
            count(*) filter (where aq.is_correct is not null)::int as attempted,
            count(*) filter (where aq.is_correct = true)::int as correct,
            count(*) filter (where aq.is_correct = false)::int as incorrect,
            coalesce(avg(aq.active_seconds) filter (where aq.is_correct is not null), 0)::float as avg_seconds
     from attempt_questions aq
     join test_attempts ta on ta.id = aq.attempt_id
     join questions q on q.id = aq.question_id
     left join chapters c on c.id = q.chapter_id
     where ta.guest_id = $1 and ta.status = 'submitted' and q.chapter_id is not null
     group by q.chapter_id, c.name, c.subject_id
     order by attempted desc
     limit 50`,
    [guestId],
  )
  return rows.map((r) => {
    const attempted = Number(r.attempted || 0)
    const correct = Number(r.correct || 0)
    return {
      chapterId: String(r.chapter_id),
      chapterName: String(r.chapter_name || r.chapter_id),
      subjectId: String(r.subject_id || ''),
      attempted,
      correct,
      incorrect: Number(r.incorrect || 0),
      accuracy: attempted > 0 ? correct / attempted : 0,
      avgSeconds: Number(r.avg_seconds || 0),
    }
  })
}

export async function recentAttempts(
  guestId: string,
  limit = 10,
): Promise<AttemptSummary[]> {
  return listAttempts(guestId, limit)
}

export async function dailyActivity(
  guestId: string,
  days = 30,
): Promise<DailyActivityRow[]> {
  const rows = await sql<Row>(
    `select activity_date::text as activity_date, questions_solved, correct_count,
            incorrect_count, practice_seconds, test_seconds, tests_completed
     from daily_activity
     where guest_id = $1
       and activity_date >= current_date - ($2::int)
     order by activity_date`,
    [guestId, Math.max(days, 1)],
  )
  return rows.map((r) => ({
    activityDate: String(r.activity_date),
    questionsSolved: Number(r.questions_solved || 0),
    correctCount: Number(r.correct_count || 0),
    incorrectCount: Number(r.incorrect_count || 0),
    practiceSeconds: Number(r.practice_seconds || 0),
    testSeconds: Number(r.test_seconds || 0),
    testsCompleted: Number(r.tests_completed || 0),
  }))
}

export async function streakDays(guestId: string): Promise<number> {
  const rows = await sql<Row>(
    `select activity_date::text as d
     from daily_activity
     where guest_id = $1 and questions_solved > 0
     order by activity_date desc
     limit 400`,
    [guestId],
  )
  if (rows.length === 0) return 0
  const dates = new Set(rows.map((r) => String(r.d)))
  const today = new Date()
  const iso = (d: Date) => d.toISOString().slice(0, 10)
  let cursor = new Date(iso(today) + 'T00:00:00Z')
  if (!dates.has(iso(cursor))) {
    cursor.setUTCDate(cursor.getUTCDate() - 1)
    if (!dates.has(iso(cursor))) return 0
  }
  let streak = 0
  while (dates.has(iso(cursor))) {
    streak += 1
    cursor.setUTCDate(cursor.getUTCDate() - 1)
  }
  return streak
}

export async function revisionQuestionIds(
  guestId: string,
  kind: string,
  limit = 40,
): Promise<string[]> {
  const lim = Math.min(Math.max(limit, 1), 100)
  switch (kind) {
    case 'wrong': {
      const rows = await sql<Row>(
        `select distinct on (aq.question_id) aq.question_id
         from attempt_questions aq
         join test_attempts ta on ta.id = aq.attempt_id
         where ta.guest_id = $1 and aq.is_correct = false
         order by aq.question_id, ta.submitted_at desc nulls last
         limit $2`,
        [guestId, lim],
      )
      return rows.map((r) => String(r.question_id))
    }
    case 'bookmark': {
      const rows = await sql<Row>(
        `select question_id from bookmarks
         where guest_id = $1
         order by created_at desc
         limit $2`,
        [guestId, lim],
      )
      return rows.map((r) => String(r.question_id))
    }
    case 'attempted': {
      const rows = await sql<Row>(
        `select distinct on (aq.question_id) aq.question_id
         from attempt_questions aq
         join test_attempts ta on ta.id = aq.attempt_id
         where ta.guest_id = $1 and aq.is_correct is not null
         order by aq.question_id, ta.submitted_at desc nulls last
         limit $2`,
        [guestId, lim],
      )
      return rows.map((r) => String(r.question_id))
    }
    case 'unattempted': {
      const rows = await sql<Row>(
        `select q.id from questions q
         where not exists (
           select 1 from attempt_questions aq
           join test_attempts ta on ta.id = aq.attempt_id
           where ta.guest_id = $1 and aq.question_id = q.id and aq.is_correct is not null
         )
         order by q.year desc nulls last, q.id
         limit $2`,
        [guestId, lim],
      )
      return rows.map((r) => String(r.id))
    }
    case 'weak': {
      const rows = await sql<Row>(
        `select q.chapter_id
         from attempt_questions aq
         join test_attempts ta on ta.id = aq.attempt_id
         join questions q on q.id = aq.question_id
         where ta.guest_id = $1 and ta.status='submitted' and q.chapter_id is not null
         group by q.chapter_id
         having count(*) filter (where aq.is_correct is not null) >= 3
         order by (count(*) filter (where aq.is_correct = true)::float
                   / nullif(count(*) filter (where aq.is_correct is not null),0)) asc
         limit 5`,
        [guestId],
      )
      if (rows.length === 0) return revisionQuestionIds(guestId, 'unattempted', lim)
      const chapterIds = rows.map((r) => String(r.chapter_id))
      return filterQuestionIds({ chapterIds, limit: lim })
    }
    case 'slow': {
      const rows = await sql<Row>(
        `select aq.question_id
         from attempt_questions aq
         join test_attempts ta on ta.id = aq.attempt_id
         where ta.guest_id = $1 and aq.active_seconds >= 90
         order by aq.active_seconds desc
         limit $2`,
        [guestId, lim],
      )
      return rows.map((r) => String(r.question_id))
    }
    default:
      return []
  }
}

export async function recommendations(guestId: string): Promise<{
  weakChapters: ChapterStatRow[]
  suggestedIds: string[]
}> {
  const stats = await chapterStats(guestId)
  const weak = stats
    .filter((s) => s.attempted >= 3 && s.accuracy < 0.6)
    .slice(0, 5)
  const chapterIds = weak.map((w) => w.chapterId)
  const suggestedIds =
    chapterIds.length > 0
      ? await filterQuestionIds({ chapterIds, limit: 20 })
      : await revisionQuestionIds(guestId, 'unattempted', 20)
  return { weakChapters: weak, suggestedIds }
}

function mapPaper(p: Row): ExamPaper {
  return {
    id: String(p.id),
    exam: String(p.exam || 'jee-main'),
    year: Number(p.year),
    examDate: p.exam_date == null ? null : String(p.exam_date),
    sessionLabel: p.session_label == null ? null : String(p.session_label),
    shift: p.shift == null ? null : Number(p.shift),
    questionCount: Number(p.question_count || 0),
    sourcePageUrl: p.source_page_url == null ? null : String(p.source_page_url),
    sourcePdfUrl: p.source_pdf_url == null ? null : String(p.source_pdf_url),
  }
}

function mapAttempt(r: Row): AttemptSummary {
  let filters: QuestionFilters = {}
  try {
    const raw = typeof r.filters === 'string' ? JSON.parse(r.filters) : r.filters
    if (raw && typeof raw === 'object') filters = raw as QuestionFilters
  } catch {
    filters = {}
  }
  const ids = Array.isArray(r.question_ids)
    ? (r.question_ids as unknown[]).map(String)
    : []
  return {
    id: String(r.id),
    guestId: String(r.guest_id),
    mode: r.mode as AttemptSummary['mode'],
    sourceType: r.source_type as AttemptSummary['sourceType'],
    title: String(r.title),
    paperId: r.paper_id == null ? null : String(r.paper_id),
    filters,
    questionIds: ids,
    durationSec: r.duration_sec == null ? null : Number(r.duration_sec),
    startedAt: String(r.started_at),
    submittedAt: r.submitted_at == null ? null : String(r.submitted_at),
    status: r.status as AttemptSummary['status'],
    totalQuestions: Number(r.total_questions || 0),
    attemptedCount: Number(r.attempted_count || 0),
    correctCount: Number(r.correct_count || 0),
    incorrectCount: Number(r.incorrect_count || 0),
    unattemptedCount: Number(r.unattempted_count || 0),
    marksObtained: Number(r.marks_obtained || 0),
    maxMarks: Number(r.max_marks || 0),
    accuracy: r.accuracy == null ? null : Number(r.accuracy),
    totalActiveSec: Number(r.total_active_sec || 0),
    reportJson: r.report_json ?? undefined,
  }
}
