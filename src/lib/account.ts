import type { Database } from './db'
import type { GooglePerson } from './googleToken'
import { hashToken } from './session'

/** Change this date when the Terms or Privacy page changes in a way people must agree to. */
export const POLICY_VERSION = '2026-12-25'

/** The oldest results are dropped beyond this many. */
export const MAX_RESULTS = 1000
const MAX_KEYS = 100
/** Results sent back to the browser, which keeps the same number. */
const RECENT_RESULTS = 50
const MAX_COUNT = 2_000_000_000

export type ResultInput = {
  id: string
  at: number
  mode: string
  durationSec: number
  rawWpm: number
  netWpm: number
  accuracy: number
  correctChars: number
  incorrectChars: number
  totalChars: number
  consistency: number
  tip: string
  weakKeys: { key: string; misses: number }[]
}

export type KeyStatInput = {
  key: string
  correct: number
  incorrect: number
  correctMs: number
  samples: number[]
  outcomes: number[]
}

/** A Google token signs someone in once. False when it was used before. */
export async function takeLogin(db: Database, credential: string, expiresAt: number) {
  const done = await db
    .prepare('insert into used_logins (token_hash, expires_at) values (?1, ?2) on conflict do nothing')
    .bind(await hashToken(credential), expiresAt + 60_000)
    .run()
  return done.meta.changes > 0
}

/**
 * Finds the account for a Google id, or makes one. Accounts are never joined by email:
 * an address can be given to another person later, the Google id cannot.
 */
export async function userForGoogle(
  db: Database,
  google: GooglePerson,
): Promise<{ id: string; active: boolean }> {
  const find = () =>
    db
      .prepare(
        `select u.id, u.status from oauth_accounts o join users u on u.id = o.user_id
         where o.provider = 'google' and o.provider_sub = ?1`,
      )
      .bind(google.sub)
      .first<{ id: string; status: string }>()
  const now = Date.now()

  let user = await find()
  if (!user) {
    const id = crypto.randomUUID()
    try {
      await db.batch([
        db
          .prepare(
            `insert into users (id, display_name, email, agreed_version, agreed_at,
               created_at, updated_at, last_active_at)
             values (?1, ?2, ?3, ?5, ?4, ?4, ?4, ?4)`,
          )
          .bind(id, google.name, google.email, now, POLICY_VERSION),
        db
          .prepare(
            `insert into oauth_accounts (provider, provider_sub, user_id, created_at)
             values ('google', ?1, ?2, ?3)`,
          )
          .bind(google.sub, id, now),
      ])
      return { id, active: true }
    } catch (error) {
      // Two first sign-ins at the same moment: the other one made the account.
      user = await find()
      if (!user) throw error
    }
  }
  await db
    .prepare(
      `update users set email = ?2, last_active_at = ?3,
         agreed_at = case when agreed_version = ?4 then agreed_at else ?3 end,
         agreed_version = ?4
       where id = ?1`,
    )
    .bind(user.id, google.email, now, POLICY_VERSION)
    .run()
  return { id: user.id, active: user.status === 'active' }
}

export async function renameUser(db: Database, userId: string, name: string) {
  await db
    .prepare('update users set display_name = ?2, updated_at = ?3 where id = ?1')
    .bind(userId, name, Date.now())
    .run()
}

/**
 * Adds new results and key counts in one transaction. Each list travels as one JSON value,
 * because the free plan allows 50 queries for each request.
 */
export async function saveProgress(
  db: Database,
  userId: string,
  results: ResultInput[],
  keys: KeyStatInput[],
) {
  const last80 = (column: string) => `(
    select json_group_array(v) from (
      select v from (
        select value as v, 0 as part, key as n from json_each(key_stats.${column})
        union all select value, 1, key from json_each(excluded.${column})
        order by part desc, n desc limit 80
      ) order by part, n))`
  await db.batch([
    db
      .prepare(
        `insert into typing_results (
           user_id, id, at_ms, mode, duration_sec, raw_wpm, net_wpm, accuracy,
           correct_chars, incorrect_chars, total_chars, consistency, tip, weak_keys)
         select ?1, value ->> 'id', value ->> 'at', value ->> 'mode', value ->> 'durationSec',
           value ->> 'rawWpm', value ->> 'netWpm', value ->> 'accuracy', value ->> 'correctChars',
           value ->> 'incorrectChars', value ->> 'totalChars', value ->> 'consistency',
           value ->> 'tip', value -> 'weakKeys'
         from json_each(?2) where true
         on conflict (user_id, id) do nothing`,
      )
      .bind(userId, JSON.stringify(results)),
    db
      .prepare(
        `delete from typing_results where user_id = ?1 and id in (
           select id from typing_results where user_id = ?1
           order by at_ms desc, id desc limit -1 offset ?2)`,
      )
      .bind(userId, MAX_RESULTS),
    db
      .prepare(
        `insert into key_stats (user_id, key_id, correct, incorrect, correct_ms, samples, outcomes)
         select ?1, value ->> 'key', value ->> 'correct', value ->> 'incorrect',
           value ->> 'correctMs', value -> 'samples', value -> 'outcomes'
         from json_each(?2) where true
         on conflict (user_id, key_id) do update set
           correct = min(${MAX_COUNT}, correct + excluded.correct),
           incorrect = min(${MAX_COUNT}, incorrect + excluded.incorrect),
           correct_ms = correct_ms + excluded.correct_ms,
           samples = ${last80('samples')},
           outcomes = ${last80('outcomes')}`,
      )
      .bind(userId, JSON.stringify(keys)),
    db
      .prepare(
        `delete from key_stats where user_id = ?1 and key_id in (
           select key_id from key_stats where user_id = ?1
           order by correct + incorrect desc, key_id limit -1 offset ?2)`,
      )
      .bind(userId, MAX_KEYS),
  ])
}

type ResultRow = {
  id: string
  at_ms: number
  mode: string
  duration_sec: number
  raw_wpm: number
  net_wpm: number
  accuracy: number
  correct_chars: number
  incorrect_chars: number
  total_chars: number
  consistency: number
  tip: string
  weak_keys: string
}

type KeyRow = {
  key_id: string
  correct: number
  incorrect: number
  correct_ms: number
  samples: string
  outcomes: string
}

/** One person's saved results and key counts, in the shape the browser stores. */
export async function cloudCopy(db: Database, userId: string, limit = RECENT_RESULTS) {
  const [results, keys] = await db.batch<ResultRow | KeyRow>([
    db
      .prepare('select * from typing_results where user_id = ?1 order by at_ms desc, id desc limit ?2')
      .bind(userId, limit),
    db.prepare('select * from key_stats where user_id = ?1').bind(userId),
  ])
  return {
    sessions: (results.results as ResultRow[]).map((r) => ({
      id: r.id,
      at: r.at_ms,
      mode: r.mode,
      durationSec: r.duration_sec,
      rawWpm: r.raw_wpm,
      netWpm: r.net_wpm,
      accuracy: r.accuracy,
      correctChars: r.correct_chars,
      incorrectChars: r.incorrect_chars,
      totalChars: r.total_chars,
      correctWords: 0,
      incorrectWords: 0,
      consistency: r.consistency,
      tip: r.tip,
      weakKeys: list(r.weak_keys),
    })),
    keyStats: Object.fromEntries(
      (keys.results as KeyRow[]).map((k) => [
        k.key_id,
        {
          correct: k.correct,
          incorrect: k.incorrect,
          correctMs: k.correct_ms,
          samples: list(k.samples),
          outcomes: list(k.outcomes),
        },
      ]),
    ),
  }
}

function list(raw: string): unknown[] {
  try {
    const rows = JSON.parse(raw) as unknown
    return Array.isArray(rows) ? rows : []
  } catch {
    return []
  }
}

export type Dashboard = {
  tests: number
  bestWpm: number
  averageWpm: number
  averageAccuracy: number
  seconds: number
  /** Newest first. */
  recent: { id: string; at: number; mode: string; wpm: number; accuracy: number; seconds: number }[]
}

export async function dashboard(db: Database, userId: string): Promise<Dashboard> {
  const [totals, recent] = await db.batch([
    db
      .prepare(
        `select count(*) as tests, coalesce(max(net_wpm), 0) as bestWpm,
           coalesce(round(avg(net_wpm)), 0) as averageWpm,
           coalesce(round(avg(accuracy), 1), 0) as averageAccuracy,
           coalesce(sum(duration_sec), 0) as seconds
         from typing_results where user_id = ?1`,
      )
      .bind(userId),
    db
      .prepare(
        `select id, at_ms as at, mode, net_wpm as wpm, accuracy, duration_sec as seconds
         from typing_results where user_id = ?1 order by at_ms desc, id desc limit 30`,
      )
      .bind(userId),
  ])
  return { ...(totals.results[0] as Omit<Dashboard, 'recent'>), recent: recent.results as Dashboard['recent'] }
}

/** Everything kept about one person, for their own download. */
export async function exportUser(db: Database, userId: string) {
  const [user, sessions, reports] = await db.batch([
    db
      .prepare(
        `select u.display_name as name, u.email, u.created_at as createdAt,
           u.last_active_at as lastActiveAt, u.agreed_version as agreedVersion, u.agreed_at as agreedAt, o.provider, o.provider_sub as googleId
         from users u join oauth_accounts o on o.user_id = u.id where u.id = ?1`,
      )
      .bind(userId),
    db
      .prepare(
        `select created_at as signedInAt, last_seen_at as lastSeenAt, expires_at as endsAt
         from sessions where user_id = ?1 order by created_at desc`,
      )
      .bind(userId),
    db
      .prepare(
        `select id, category, description, contact_email as contactEmail, status,
           created_at as createdAt from feedback_reports where user_id = ?1 order by created_at desc`,
      )
      .bind(userId),
  ])
  const progress = await cloudCopy(db, userId, MAX_RESULTS)
  return {
    note: 'Times are milliseconds since 1 January 1970, UTC.',
    account: user.results[0],
    signIns: sessions.results,
    typingResults: progress.sessions,
    keyStats: progress.keyStats,
    feedback: reports.results,
  }
}

/**
 * Deletes the account. Its results, key counts and sessions go with it (see the migrations).
 * Feedback stays without the link to the person and without the email address.
 */
export async function deleteUser(db: Database, userId: string) {
  await db.batch([
    db
      .prepare('update feedback_reports set contact_email = null, user_id = null where user_id = ?1')
      .bind(userId),
    db.prepare('delete from users where id = ?1').bind(userId),
  ])
}
