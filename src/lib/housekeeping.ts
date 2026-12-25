import type { Database } from './db'

const DAY = 24 * 60 * 60 * 1000

/** How long data is kept. The Privacy page and docs/PRIVACY_DATA_MAP.md promise these numbers. */
export const KEEP = {
  /** A contact email, after its report is resolved or closed. */
  contactEmail: 90 * DAY,
  /** A report, after it is resolved or closed. */
  report: 365 * DAY,
  /** The record of what administrators did. */
  audit: 2 * 365 * DAY,
  /** An account that nobody has used. */
  unusedAccount: 3 * 365 * DAY,
}

/** Removes what is past its time. Runs after a sign-in or a feedback report. */
export async function tidy(db: Database, now = Date.now()) {
  await db.batch([
    db.prepare('delete from sessions where expires_at < ?1').bind(now),
    db.prepare('delete from used_logins where expires_at < ?1').bind(now),
    db
      .prepare(
        'update feedback_reports set contact_email = null where contact_email is not null and closed_at < ?1',
      )
      .bind(now - KEEP.contactEmail),
    db.prepare('delete from feedback_reports where closed_at < ?1').bind(now - KEEP.report),
    db.prepare('delete from admin_audit where created_at < ?1').bind(now - KEEP.audit),
    db
      .prepare("delete from users where last_active_at < ?1 and role = 'user'")
      .bind(now - KEEP.unusedAccount),
  ])
}
