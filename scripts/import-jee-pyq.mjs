/**
 * Import AcadXL-extracted JEE PYQ JSON + asset metadata into Postgres/PGlite.
 *
 * Usage:
 *   JEE_DATA_ROOT=/opt/cursor/artifacts/jee-acadxl \
 *   PGLITE_DATA_DIR=.data/pglite \
 *   node scripts/import-jee-pyq.mjs
 *
 * With DATABASE_URL set, imports into Postgres instead of PGlite.
 */
import { createHash, randomUUID } from 'node:crypto'
import { mkdir, readdir, readFile, stat } from 'node:fs/promises'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { PGlite } from '@electric-sql/pglite'
import pg from 'pg'

const ROOT =
  process.env.JEE_DATA_ROOT?.trim() ||
  '/opt/cursor/artifacts/jee-acadxl'
const dataDir =
  process.env.PGLITE_DATA_DIR?.trim() ||
  path.join(process.cwd(), '.data', 'pglite')
const databaseUrl = process.env.DATABASE_URL?.trim() ?? ''

const MONTHS = {
  jan: 'January',
  january: 'January',
  feb: 'February',
  february: 'February',
  mar: 'March',
  march: 'March',
  apr: 'April',
  april: 'April',
  may: 'May',
  jun: 'June',
  june: 'June',
  jul: 'July',
  july: 'July',
  aug: 'August',
  august: 'August',
  sep: 'September',
  sept: 'September',
  september: 'September',
  oct: 'October',
  october: 'October',
  nov: 'November',
  november: 'November',
  dec: 'December',
  december: 'December',
}

function titleCaseSlug(slug) {
  return String(slug || '')
    .split('-')
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ')
}

function parseSessionFromPaper(paper) {
  if (paper.session_label) return paper.session_label
  const id = String(paper.id || '')
  if (/offline/i.test(id)) return 'Offline'
  if (/online/i.test(id) && !/shift/i.test(id)) return 'Online'
  for (const [key, label] of Object.entries(MONTHS)) {
    const re = new RegExp(`(?:^|[-_])${key}(?:[-_]|$)`, 'i')
    if (re.test(id)) return label
  }
  if (paper.exam_date) {
    const m = String(paper.exam_date).match(/^\d{4}-(\d{2})/)
    const map = {
      '01': 'January',
      '02': 'February',
      '03': 'March',
      '04': 'April',
      '05': 'May',
      '06': 'June',
      '07': 'July',
      '08': 'August',
      '09': 'September',
      '10': 'October',
      '11': 'November',
      '12': 'December',
    }
    if (m && map[m[1]]) return map[m[1]]
  }
  return 'Main'
}

function assetIdFor(relPath) {
  return createHash('sha1').update(relPath).digest('hex').slice(0, 24)
}

function asTextValue(v) {
  if (v === null || v === undefined || v === '') return null
  return String(v)
}

function stripLatexNoise(s) {
  return String(s || '')
    .replace(/\$+/g, ' ')
    .replace(/\\[a-zA-Z]+/g, ' ')
    .replace(/[{}]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

async function walkJson(dir) {
  const out = []
  async function walk(current) {
    let entries = []
    try {
      entries = await readdir(current, { withFileTypes: true })
    } catch {
      return
    }
    for (const entry of entries) {
      const full = path.join(current, entry.name)
      if (entry.isDirectory()) await walk(full)
      else if (entry.name.endsWith('.json')) out.push(full)
    }
  }
  await walk(dir)
  return out.sort()
}

async function createDb() {
  if (databaseUrl) {
    const client = new pg.Client({
      connectionString:
        process.env.DATABASE_URL_UNPOOLED?.trim() || databaseUrl,
    })
    await client.connect()
    return {
      kind: 'pg',
      async query(text, params = []) {
        return (await client.query(text, params)).rows
      },
      async exec(text) {
        await client.query(text)
      },
      async end() {
        await client.end()
      },
    }
  }
  await mkdir(dataDir, { recursive: true })
  const db = new PGlite(dataDir)
  await db.exec(`
    create table if not exists schema_migrations (
      name text primary key,
      applied_at timestamptz not null default now()
    )
  `)
  const done = new Set(
    (await db.query('select name from schema_migrations')).rows.map(
      (r) => r.name,
    ),
  )
  const files = (await readdir('migrations'))
    .filter((f) => f.endsWith('.sql'))
    .sort()
  for (const file of files) {
    if (done.has(file)) continue
    await db.exec(await readFile(path.join('migrations', file), 'utf8'))
    await db.query('insert into schema_migrations (name) values ($1)', [file])
    console.log('migrate:', file)
  }
  return {
    kind: 'pglite',
    async query(text, params = []) {
      return (await db.query(text, params)).rows
    },
    async exec(text) {
      await db.exec(text)
    },
    async end() {},
  }
}

async function upsertAsset(db, relPath, kind, alt) {
  if (!relPath) return null
  const normalized = relPath.replace(/^\/+/, '')
  const id = assetIdFor(normalized)
  let bytes = null
  try {
    bytes = (await stat(path.join(ROOT, normalized))).size
  } catch {
    /* missing on disk is reported later */
  }
  await db.query(
    `insert into assets (id, path, url, kind, bytes, alt)
     values ($1,$2,$3,$4,$5,$6)
     on conflict (id) do update set
       path = excluded.path,
       url = excluded.url,
       kind = excluded.kind,
       bytes = coalesce(excluded.bytes, assets.bytes),
       alt = coalesce(excluded.alt, assets.alt)`,
    [
      id,
      normalized,
      `/api/pyq/assets/${normalized.replace(/^assets\//, '')}`,
      kind,
      bytes,
      alt || null,
    ],
  )
  return id
}

async function importQuestion(db, q, ctx, report) {
  const subject = (q.subject || ctx.subject || '').toLowerCase()
  if (!['physics', 'chemistry', 'mathematics'].includes(subject)) {
    report.skipped.push({ id: q.id, reason: 'bad_subject' })
    return
  }
  const type = q.type || 'other'
  const stemLatex = q.stem?.latex || ''
  const answer = q.answer || {}
  const solution = q.solution || {}
  const chapterId = ctx.chapterId || null
  const paperId = ctx.paperId || null
  const sourceKind = ctx.sourceKind
  const searchText = [
    q.id,
    stemLatex,
    ...(q.options || []).map((o) => o.latex || ''),
    chapterId || '',
    subject,
    String(q.year || ''),
  ]
    .map(stripLatexNoise)
    .join(' ')
    .slice(0, 8000)

  await db.query(
    `insert into questions (
      id, subject_id, chapter_id, paper_id, q_no, section, type, stem_latex,
      marks, negative_marks, difficulty, correct_option, correct_value, value_tolerance,
      solution_latex, solution_status, source_kind, source_pdf, source_pages,
      year, shift, session_label, exam_date, search_text, updated_at
    ) values (
      $1,$2,$3,$4,$5,$6,$7,$8,
      $9,$10,$11,$12,$13,$14,
      $15,$16,$17,$18,$19,
      $20,$21,$22,$23,$24, now()
    )
    on conflict (id) do update set
      subject_id = excluded.subject_id,
      chapter_id = coalesce(excluded.chapter_id, questions.chapter_id),
      paper_id = coalesce(excluded.paper_id, questions.paper_id),
      q_no = excluded.q_no,
      section = excluded.section,
      type = excluded.type,
      stem_latex = excluded.stem_latex,
      marks = excluded.marks,
      negative_marks = excluded.negative_marks,
      correct_option = excluded.correct_option,
      correct_value = excluded.correct_value,
      value_tolerance = excluded.value_tolerance,
      solution_latex = excluded.solution_latex,
      solution_status = excluded.solution_status,
      source_kind = excluded.source_kind,
      source_pdf = excluded.source_pdf,
      source_pages = excluded.source_pages,
      year = excluded.year,
      shift = excluded.shift,
      session_label = excluded.session_label,
      exam_date = excluded.exam_date,
      search_text = excluded.search_text,
      updated_at = now()`,
    [
      q.id,
      subject,
      chapterId,
      paperId,
      q.q_no ?? null,
      q.section ?? null,
      type,
      stemLatex,
      q.marks ?? null,
      q.negative_marks ?? null,
      q.difficulty ?? null,
      answer.correct_option ?? null,
      asTextValue(answer.correct_value),
      answer.tolerance ?? 0,
      solution.latex ?? null,
      solution.status || 'pending',
      sourceKind,
      ctx.sourcePdf || q.source_pdf || null,
      q.source_pages || null,
      q.year ?? ctx.year ?? null,
      q.shift ?? ctx.shift ?? null,
      q.session_label ?? ctx.sessionLabel ?? null,
      q.exam_date ?? ctx.examDate ?? null,
      searchText,
    ],
  )

  await db.query('delete from question_options where question_id = $1', [q.id])
  for (const opt of q.options || []) {
    let assetId = null
    if (opt.image) {
      const imgPath = typeof opt.image === 'string' ? opt.image : opt.image.path
      assetId = await upsertAsset(
        db,
        imgPath,
        'option_figure',
        `Option ${opt.label}`,
      )
      if (assetId) report.assets += 1
    }
    await db.query(
      `insert into question_options (question_id, label, latex, asset_id)
       values ($1,$2,$3,$4)`,
      [q.id, opt.label, opt.latex || '', assetId],
    )
  }

  await db.query('delete from question_assets where question_id = $1', [q.id])
  let pos = 0
  for (const img of q.stem?.images || []) {
    const imgPath = typeof img === 'string' ? img : img.path
    const assetId = await upsertAsset(
      db,
      imgPath,
      img.role || 'stem_figure',
      img.alt || `Figure for ${q.id}`,
    )
    if (!assetId) continue
    report.assets += 1
    await db.query(
      `insert into question_assets (question_id, asset_id, role, position)
       values ($1,$2,$3,$4)
       on conflict do nothing`,
      [q.id, assetId, img.role || 'stem_figure', pos++],
    )
  }
  for (const img of solution.images || []) {
    const imgPath = typeof img === 'string' ? img : img.path
    const assetId = await upsertAsset(
      db,
      imgPath,
      'solution_figure',
      img.alt || `Solution figure for ${q.id}`,
    )
    if (!assetId) continue
    report.assets += 1
    await db.query(
      `insert into question_assets (question_id, asset_id, role, position)
       values ($1,$2,$3,$4)
       on conflict do nothing`,
      [q.id, assetId, 'solution_figure', pos++],
    )
  }

  if (chapterId) {
    await db.query(
      `insert into question_chapters (question_id, chapter_id, is_primary)
       values ($1,$2,true)
       on conflict do nothing`,
      [q.id, chapterId],
    )
  }

  report.questions += 1
}

async function main() {
  console.log('JEE import root:', ROOT)
  console.log('DB:', databaseUrl ? 'postgres' : `pglite:${dataDir}`)
  const db = await createDb()
  const runId = randomUUID()
  const report = {
    chapters: 0,
    papers: 0,
    questions: 0,
    assets: 0,
    failed: [],
    skipped: [],
  }
  await db.query(
    `insert into import_runs (id, source_root, status, report)
     values ($1,$2,'running','{}'::jsonb)`,
    [runId, ROOT],
  )

  try {
    const catalogPath = path.join(ROOT, 'catalog.json')
    let catalog = null
    try {
      catalog = JSON.parse(await readFile(catalogPath, 'utf8'))
    } catch {
      console.warn('catalog.json missing; deriving from extracted files')
    }

    // Chapters
    const chapterFiles = await walkJson(path.join(ROOT, 'extracted', 'chapters'))
    for (const file of chapterFiles) {
      try {
        const data = JSON.parse(await readFile(file, 'utf8'))
        const subject = (data.subject || '').toLowerCase()
        const slug = data.slug || path.basename(file, '.json')
        const id = data.id || `${subject}:${slug}`
        const cat =
          catalog?.chapters?.find(
            (c) => c.subject === subject && c.slug === slug,
          ) || null
        await db.query(
          `insert into chapters (id, subject_id, slug, name, source_page_url, source_pdf_url)
           values ($1,$2,$3,$4,$5,$6)
           on conflict (id) do update set
             name = excluded.name,
             source_page_url = coalesce(excluded.source_page_url, chapters.source_page_url),
             source_pdf_url = coalesce(excluded.source_pdf_url, chapters.source_pdf_url)`,
          [
            id,
            subject,
            slug,
            titleCaseSlug(slug),
            cat?.page_url || null,
            cat?.download_url || null,
          ],
        )
        report.chapters += 1
        for (const q of data.questions || []) {
          try {
            await importQuestion(
              db,
              q,
              {
                subject,
                chapterId: id,
                sourceKind: 'chapter_pdf',
                sourcePdf: data.source_pdf || null,
                year: q.year,
                shift: q.shift,
                sessionLabel: q.session_label,
                examDate: q.exam_date,
              },
              report,
            )
          } catch (err) {
            report.failed.push({
              id: q.id,
              error: String(err?.message || err),
            })
          }
        }
        if (report.chapters % 10 === 0) {
          console.log(
            `chapters ${report.chapters}/${chapterFiles.length}, questions ${report.questions}`,
          )
        }
      } catch (err) {
        report.failed.push({ file, error: String(err?.message || err) })
      }
    }

    // Full papers
    const paperFiles = await walkJson(
      path.join(ROOT, 'extracted', 'full_papers'),
    )
    for (const file of paperFiles) {
      try {
        const data = JSON.parse(await readFile(file, 'utf8'))
        const id = data.id
        const sessionLabel = parseSessionFromPaper(data)
        const cat =
          catalog?.full_papers?.find((p) => p.paper_slug === id) || null
        await db.query(
          `insert into exam_papers (
             id, exam, year, exam_date, session_label, shift, question_count,
             source_page_url, source_pdf_url
           ) values ($1,'jee-main',$2,$3,$4,$5,$6,$7,$8)
           on conflict (id) do update set
             year = excluded.year,
             exam_date = excluded.exam_date,
             session_label = excluded.session_label,
             shift = excluded.shift,
             question_count = excluded.question_count,
             source_page_url = coalesce(excluded.source_page_url, exam_papers.source_page_url),
             source_pdf_url = coalesce(excluded.source_pdf_url, exam_papers.source_pdf_url)`,
          [
            id,
            data.year,
            data.exam_date || null,
            sessionLabel,
            data.shift ?? null,
            (data.questions || []).length,
            cat?.page_url || null,
            cat?.download_url || data.source_pdf || null,
          ],
        )
        // Default marking scheme per paper
        for (const [questionType, marks, negative] of [
          ['mcq_single', 4, 1],
          ['mcq_multi', 4, 0],
          ['numerical', 4, 0],
          ['assert_reason', 4, 1],
        ]) {
          await db.query(
            `insert into marking_schemes (id, paper_id, question_type, marks, negative_marks)
             values ($1,$2,$3,$4,$5)
             on conflict (paper_id, question_type) do update set
               marks = excluded.marks,
               negative_marks = excluded.negative_marks`,
            [`${id}:${questionType}`, id, questionType, marks, negative],
          )
        }
        report.papers += 1
        for (const q of data.questions || []) {
          try {
            await importQuestion(
              db,
              q,
              {
                subject: q.subject,
                paperId: id,
                sourceKind: 'full_paper_pdf',
                sourcePdf: data.source_pdf || null,
                year: data.year,
                shift: data.shift,
                sessionLabel,
                examDate: data.exam_date,
              },
              report,
            )
          } catch (err) {
            report.failed.push({
              id: q.id,
              error: String(err?.message || err),
            })
          }
        }
        if (report.papers % 20 === 0) {
          console.log(
            `papers ${report.papers}/${paperFiles.length}, questions ${report.questions}`,
          )
        }
      } catch (err) {
        report.failed.push({ file, error: String(err?.message || err) })
      }
    }

    const counts = await db.query(`
      select
        (select count(*)::int from chapters) as chapters,
        (select count(*)::int from exam_papers) as papers,
        (select count(*)::int from questions) as questions,
        (select count(*)::int from assets) as assets,
        (select count(*)::int from question_options) as options
    `)
    report.db_counts = counts[0]
    report.status = report.failed.length ? 'completed_with_errors' : 'ok'
    await db.query(
      `update import_runs
       set finished_at = now(), status = $2, report = $3::jsonb
       where id = $1`,
      [runId, report.status, JSON.stringify(report)],
    )
    console.log('IMPORT DONE', JSON.stringify(report.db_counts, null, 2))
    console.log('failed', report.failed.length, 'skipped', report.skipped.length)
    await writeReport(report)
  } catch (err) {
    await db.query(
      `update import_runs
       set finished_at = now(), status = 'failed', report = $2::jsonb
       where id = $1`,
      [runId, JSON.stringify({ error: String(err?.message || err), ...report })],
    )
    throw err
  } finally {
    await db.end()
  }
}

async function writeReport(report) {
  const out = path.join(process.cwd(), 'data', 'jee-import-report.json')
  await mkdir(path.dirname(out), { recursive: true })
  const { writeFile } = await import('node:fs/promises')
  await writeFile(out, JSON.stringify(report, null, 2))
  console.log('wrote', out)
}

const isMain =
  process.argv[1] &&
  import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href
if (isMain) {
  main().catch((err) => {
    console.error(err)
    process.exit(1)
  })
}
