import { afterReply, bindings, errorName, logEvent } from './cloudflare'
import type { Database } from './db'
import { SITE } from './site'

export const CATEGORIES = ['bug', 'typing_test', 'login', 'performance', 'feature', 'general'] as const
export const STATUSES = ['new', 'under_review', 'in_progress', 'resolved', 'closed'] as const
export type Category = (typeof CATEGORIES)[number]
export type ReportStatus = (typeof STATUSES)[number]

export const CATEGORY_NAMES: Record<Category, string> = {
  bug: 'Bug report',
  typing_test: 'Typing test problem',
  login: 'Sign-in problem',
  performance: 'Slow or stuck',
  feature: 'Idea',
  general: 'General feedback',
}

export const DESCRIPTION = { min: 10, max: 2000 }

/** Stops a flood from filling the free database or the inbox. */
const REPORTS_PER_DAY = 200
const EMAILS_PER_HOUR = 20

export type ReportInput = { category: Category; description: string; contactEmail: string | null }

/** Letters and digits that are not mistaken for each other. */
const REFERENCE_LETTERS = '23456789ABCDEFGHJKMNPQRSTUVWXYZ'

function newReference(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(10))
  return `TD-${[...bytes].map((b) => REFERENCE_LETTERS[b % REFERENCE_LETTERS.length]).join('')}`
}

export const isReference = (id: unknown): id is string =>
  typeof id === 'string' && /^TD-[2-9A-HJKMNP-Z]{10}$/.test(id)

export function parseReport(body: Record<string, unknown>): ReportInput | null {
  const category = CATEGORIES.find((c) => c === body.category)
  if (!category || typeof body.description !== 'string') return null
  // Line breaks stay. Other control characters have no use in a message.
  const description = body.description
    .replaceAll('\r\n', '\n')
    .replace(/[^\P{Cc}\n\t]/gu, '')
    .trim()
  if (description.length < DESCRIPTION.min || description.length > DESCRIPTION.max) return null
  const email = typeof body.email === 'string' ? body.email.trim() : ''
  if (email && (email.length > 254 || !/^[^\s@<>",;:\\]+@[^\s@<>",;:\\]+\.[^\s@<>",;:\\]+$/.test(email))) {
    return null
  }
  return { category, description, contactEmail: email || null }
}

/** Saves the report first. The email is only a notice, so its failure loses nothing. */
export async function saveReport(
  db: Database,
  report: ReportInput,
  userId: string | null,
): Promise<string | null> {
  const id = newReference()
  const now = Date.now()
  const saved = await db
    .prepare(
      `insert into feedback_reports
         (id, user_id, category, description, contact_email, created_at, updated_at)
       select ?1, ?2, ?3, ?4, ?5, ?6, ?6
       where (select count(*) from feedback_reports where created_at > ?7) < ?8`,
    )
    .bind(
      id,
      userId,
      report.category,
      report.description,
      report.contactEmail,
      now,
      now - 24 * 60 * 60 * 1000,
      REPORTS_PER_DAY,
    )
    .run()
  if (saved.meta.changes === 0) {
    logEvent('feedback_day_full')
    return null
  }
  await afterReply(notify(db, id, report, now))
  return id
}

/**
 * Tells the site owner about a new report. The address comes from the Worker's settings
 * and the subject from fixed words, so a visitor cannot choose who gets mail or what it says there.
 */
async function notify(db: Database, id: string, report: ReportInput, now: number) {
  const { EMAIL } = bindings()
  const to = process.env.ADMIN_EMAIL?.trim()
  const from = process.env.EMAIL_FROM?.trim()
  let status = 'off'
  if (EMAIL && to && from) {
    const sent = await db
      .prepare("select count(*) as n from feedback_reports where email_status = 'sent' and created_at > ?1")
      .bind(now - 60 * 60 * 1000)
      .first<{ n: number }>()
    if ((sent?.n ?? 0) >= EMAILS_PER_HOUR) {
      status = 'skipped'
    } else {
      const summary = report.description.replace(/\s+/g, ' ').slice(0, 200)
      try {
        await EMAIL.send({
          to,
          from,
          subject: `[Typing Desk] ${CATEGORY_NAMES[report.category]} ${id}`,
          text: [
            `Report: ${id}`,
            `Type: ${CATEGORY_NAMES[report.category]}`,
            '',
            'Start of the message, written by a visitor. Do not open links in it that you do not trust:',
            summary,
            '',
            `Read it in full: ${SITE.url}/admin`,
          ].join('\n'),
        })
        status = 'sent'
      } catch (error) {
        status = 'failed'
        logEvent('feedback_email_failed', { report: id, error: errorName(error) })
      }
    }
  }
  await db
    .prepare('update feedback_reports set email_status = ?2 where id = ?1')
    .bind(id, status)
    .run()
}
