import type { Database } from './db'
import type { Category, ReportStatus } from './feedback'

export type ReportRow = {
  id: string
  category: Category
  status: ReportStatus
  description: string
  contactEmail: string | null
  /** Only whether the sender had an account. Who it was is not shown. */
  signedIn: 0 | 1
  emailStatus: string
  createdAt: number
  updatedAt: number
}
export type ReportNote = { id: string; body: string; author: string; createdAt: number }

const COLUMNS = `id, category, status, description, contact_email as contactEmail,
  user_id is not null as signedIn, email_status as emailStatus,
  created_at as createdAt, updated_at as updatedAt`
export const PAGE_SIZE = 25

export async function listReports(
  db: Database,
  filter: { category: string | null; status: string | null; before: number | null },
) {
  const [rows, counts] = await db.batch([
    db
      .prepare(
        `select ${COLUMNS} from feedback_reports
         where (?1 is null or category = ?1) and (?2 is null or status = ?2)
           and (?3 is null or created_at < ?3)
         order by created_at desc limit ?4`,
      )
      .bind(filter.category, filter.status, filter.before, PAGE_SIZE + 1),
    db.prepare('select status, count(*) as n from feedback_reports group by status'),
  ])
  const reports = rows.results as ReportRow[]
  return {
    reports: reports.slice(0, PAGE_SIZE),
    more: reports.length > PAGE_SIZE,
    counts: Object.fromEntries((counts.results as { status: string; n: number }[]).map((c) => [c.status, c.n])),
  }
}

export async function reportNotes(db: Database, id: string): Promise<ReportNote[]> {
  const notes = await db
    .prepare(
      `select n.id, n.body, coalesce(u.display_name, 'Former administrator') as author,
         n.created_at as createdAt
       from report_notes n left join users u on u.id = n.author_id
       where n.report_id = ?1 order by n.created_at, n.id`,
    )
    .bind(id)
    .all<ReportNote>()
  return notes.results
}

/** Written in the same transaction as the change, and only when the report exists. */
function audit(db: Database, adminId: string, action: string, report: string, detail = '') {
  return db
    .prepare(
      `insert into admin_audit (id, admin_id, action, target, detail, created_at)
       select ?1, ?2, ?3, ?4, ?5, ?6 where exists (select 1 from feedback_reports where id = ?4)`,
    )
    .bind(crypto.randomUUID(), adminId, action, report, detail, Date.now())
}

export async function setReportStatus(db: Database, adminId: string, id: string, status: ReportStatus) {
  const now = Date.now()
  const finished = status === 'resolved' || status === 'closed'
  const [, changed] = await db.batch([
    audit(db, adminId, 'status', id, status),
    db
      .prepare(
        `update feedback_reports set status = ?2, updated_at = ?3,
           closed_at = case when ?4 then coalesce(closed_at, ?3) end where id = ?1`,
      )
      .bind(id, status, now, finished ? 1 : 0),
  ])
  return changed.meta.changes > 0
}

export async function addReportNote(db: Database, adminId: string, id: string, body: string) {
  const [, added] = await db.batch([
    audit(db, adminId, 'note', id),
    db
      .prepare(
        `insert into report_notes (id, report_id, author_id, body, created_at)
         select ?1, ?2, ?3, ?4, ?5 where exists (select 1 from feedback_reports where id = ?2)`,
      )
      .bind(crypto.randomUUID(), id, adminId, body, Date.now()),
  ])
  return added.meta.changes > 0
}

export async function deleteReport(db: Database, adminId: string, id: string) {
  const [, removed] = await db.batch([
    audit(db, adminId, 'delete', id),
    db.prepare('delete from feedback_reports where id = ?1').bind(id),
  ])
  return removed.meta.changes > 0
}
