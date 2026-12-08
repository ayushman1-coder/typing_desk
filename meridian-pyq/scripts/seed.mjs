/**
 * Load seed/bank.json.gz into Postgres when the question bank is empty.
 * Runs on hosted builds after migrate (DATABASE_URL set).
 */
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { gunzipSync } from 'node:zlib'
import pg from 'pg'

const url = process.env.DATABASE_URL?.trim() ?? ''
const seedPath = path.join(process.cwd(), 'seed', 'bank.json.gz')

if (url === '') {
  console.log('seed: no DATABASE_URL — skip')
  process.exit(0)
}

let raw
try {
  raw = await readFile(seedPath)
} catch {
  console.log('seed: no seed/bank.json.gz — skip')
  process.exit(0)
}

function rowValues(columns, row) {
  return columns.map((c) => {
    let v = row[c]
    if (v === undefined) v = null
    if (c === 'asset_id') return null // figures not shipped in seed v1
    return v
  })
}

async function insertTable(client, table, rows, columns) {
  if (!rows?.length) return 0
  let inserted = 0
  const batchSize = 150
  for (let i = 0; i < rows.length; i += batchSize) {
    const batch = rows.slice(i, i + batchSize)
    const params = []
    const valuesSql = batch
      .map((row) => {
        const vals = rowValues(columns, row)
        const placeholders = vals.map((val) => {
          params.push(val)
          return `$${params.length}`
        })
        return `(${placeholders.join(',')})`
      })
      .join(',')
    const sql = `insert into ${table} (${columns.join(',')}) values ${valuesSql} on conflict do nothing`
    await client.query(sql, params)
    inserted += batch.length
  }
  return inserted
}

const data = JSON.parse(gunzipSync(raw).toString('utf8'))

const client = new pg.Client({
  connectionString: process.env.DATABASE_URL_UNPOOLED?.trim() || url,
})
await client.connect()
try {
  await client.query("set lock_timeout = '120s'")
  await client.query('select pg_advisory_lock(7272743)')

  const existing = await client.query('select count(*)::int as n from questions')
  if (Number(existing.rows[0].n) > 0 && process.env.FORCE_SEED !== '1') {
    console.log(`seed: questions already present (${existing.rows[0].n}) — skip`)
    process.exit(0)
  }

  console.log('seed: loading bank…')

  const order = [
    ['subjects', ['id', 'name']],
    ['chapters', ['id', 'subject_id', 'slug', 'name', 'source_page_url', 'source_pdf_url']],
    [
      'exam_papers',
      [
        'id',
        'exam',
        'year',
        'exam_date',
        'session_label',
        'shift',
        'question_count',
        'source_page_url',
        'source_pdf_url',
      ],
    ],
    [
      'marking_schemes',
      ['id', 'paper_id', 'question_type', 'marks', 'negative_marks', 'notes'],
    ],
    [
      'questions',
      [
        'id',
        'subject_id',
        'chapter_id',
        'paper_id',
        'q_no',
        'section',
        'type',
        'stem_latex',
        'marks',
        'negative_marks',
        'difficulty',
        'correct_option',
        'correct_value',
        'value_tolerance',
        'solution_latex',
        'solution_status',
        'source_kind',
        'source_pdf',
        'source_pages',
        'year',
        'shift',
        'session_label',
        'exam_date',
        'search_text',
        'created_at',
        'updated_at',
      ],
    ],
    ['question_options', ['question_id', 'label', 'latex', 'asset_id']],
    ['question_chapters', ['question_id', 'chapter_id', 'is_primary']],
  ]

  for (const [table, cols] of order) {
    const n = await insertTable(client, table, data[table] || [], cols)
    console.log(`seed: ${table} ~${n}`)
  }

  const check = await client.query('select count(*)::int as n from questions')
  console.log(`seed: done — ${check.rows[0].n} questions`)
} finally {
  await client.end()
}
