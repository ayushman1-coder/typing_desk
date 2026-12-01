import { sql } from './db'

export type ProfileRow = {
  user_sub: string
  email: string
  name: string
  phone: string
  created_at: string
  updated_at: string
}

export async function upsertProfile(input: {
  sub: string
  email: string
  name: string
}): Promise<ProfileRow> {
  const rows = await sql<ProfileRow>(
    `insert into profiles (user_sub, email, name)
     values ($1, $2, $3)
     on conflict (user_sub) do update set
       email = excluded.email,
       name = case
         when profiles.name = '' then excluded.name
         else profiles.name
       end,
       updated_at = now()
     returning *`,
    [input.sub, input.email, input.name],
  )
  return rows[0]
}

export async function updateProfileExtras(
  sub: string,
  patch: { name?: string; phone?: string },
): Promise<ProfileRow | null> {
  const rows = await sql<ProfileRow>(
    `update profiles set
       name = coalesce($2, name),
       phone = coalesce($3, phone),
       updated_at = now()
     where user_sub = $1
     returning *`,
    [sub, patch.name ?? null, patch.phone ?? null],
  )
  return rows[0] ?? null
}

export async function getProfile(sub: string): Promise<ProfileRow | null> {
  const rows = await sql<ProfileRow>(
    `select * from profiles where user_sub = $1`,
    [sub],
  )
  return rows[0] ?? null
}

export type SessionInput = {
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

export async function saveSessions(sub: string, sessions: SessionInput[]) {
  for (const s of sessions) {
    await sql(
      `insert into typing_sessions (
         id, user_sub, at_ms, mode, duration_sec, raw_wpm, net_wpm, accuracy,
         correct_chars, incorrect_chars, total_chars, consistency, tip, weak_keys
       ) values (
         $1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14::jsonb
       )
       on conflict (user_sub, id) do nothing`,
      [
        s.id,
        sub,
        s.at,
        s.mode,
        s.durationSec,
        s.rawWpm,
        s.netWpm,
        s.accuracy,
        s.correctChars,
        s.incorrectChars,
        s.totalChars,
        s.consistency,
        s.tip,
        JSON.stringify(s.weakKeys ?? []),
      ],
    )
  }
}

export async function listSessions(sub: string, limit = 50) {
  return sql<{
    id: string
    at_ms: string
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
    weak_keys: { key: string; misses: number }[] | string
  }>(
    `select * from typing_sessions where user_sub = $1 order by at_ms desc limit $2`,
    [sub, limit],
  )
}

export type KeyStatInput = {
  key: string
  correct: number
  incorrect: number
  correctMs: number
  samples: number[]
  outcomes: number[]
}

export async function mergeKeyStats(sub: string, stats: KeyStatInput[]) {
  for (const k of stats) {
    const existing = await sql<{
      correct: number
      incorrect: number
      correct_ms: number
      samples: number[] | string
      outcomes: number[] | string
    }>(`select * from key_stats where user_sub = $1 and key_id = $2`, [sub, k.key])

    const cur = existing[0]
    const curSamples = parseJsonArray(cur?.samples)
    const curOutcomes = parseJsonArray(cur?.outcomes)
    const next = {
      correct: (cur?.correct ?? 0) + k.correct,
      incorrect: (cur?.incorrect ?? 0) + k.incorrect,
      correctMs: (cur?.correct_ms ?? 0) + k.correctMs,
      samples: [...curSamples, ...k.samples].slice(-80),
      outcomes: [...curOutcomes, ...k.outcomes].slice(-80),
    }

    await sql(
      `insert into key_stats (user_sub, key_id, correct, incorrect, correct_ms, samples, outcomes, updated_at)
       values ($1,$2,$3,$4,$5,$6::jsonb,$7::jsonb, now())
       on conflict (user_sub, key_id) do update set
         correct = excluded.correct,
         incorrect = excluded.incorrect,
         correct_ms = excluded.correct_ms,
         samples = excluded.samples,
         outcomes = excluded.outcomes,
         updated_at = now()`,
      [
        sub,
        k.key,
        next.correct,
        next.incorrect,
        next.correctMs,
        JSON.stringify(next.samples),
        JSON.stringify(next.outcomes),
      ],
    )
  }
}

export async function listKeyStats(sub: string) {
  return sql<{
    key_id: string
    correct: number
    incorrect: number
    correct_ms: number
    samples: number[] | string
    outcomes: number[] | string
  }>(`select * from key_stats where user_sub = $1`, [sub])
}

/** Permanently remove this user's cloud profile, sessions, and key stats. */
export async function deleteUserData(sub: string): Promise<{
  deletedSessions: number
  deletedKeys: number
  deletedProfile: boolean
}> {
  const sessionRows = await sql<{ id: string }>(
    `delete from typing_sessions where user_sub = $1 returning id`,
    [sub],
  )
  const keyRows = await sql<{ key_id: string }>(
    `delete from key_stats where user_sub = $1 returning key_id`,
    [sub],
  )
  const profileRows = await sql<{ user_sub: string }>(
    `delete from profiles where user_sub = $1 returning user_sub`,
    [sub],
  )
  return {
    deletedSessions: sessionRows.length,
    deletedKeys: keyRows.length,
    deletedProfile: profileRows.length > 0,
  }
}

export async function accountSummary(sub: string) {
  const sessions = await listSessions(sub, 200)
  const best = sessions.reduce((m, s) => Math.max(m, s.net_wpm), 0)
  const recent = sessions.slice(0, 10)
  const avg =
    recent.length === 0
      ? 0
      : Math.round(recent.reduce((s, r) => s + r.net_wpm, 0) / recent.length)
  const avgAcc =
    recent.length === 0
      ? 0
      : Math.round(
          (recent.reduce((s, r) => s + Number(r.accuracy), 0) / recent.length) * 10,
        ) / 10
  return {
    sessionCount: sessions.length,
    bestNetWpm: best,
    avgNetWpm: avg,
    avgAccuracy: avgAcc,
  }
}

function parseJsonArray(value: unknown): number[] {
  if (Array.isArray(value)) return value.filter((n) => typeof n === 'number')
  if (typeof value === 'string') {
    try {
      const parsed = JSON.parse(value) as unknown
      return Array.isArray(parsed) ? parsed.filter((n) => typeof n === 'number') : []
    } catch {
      return []
    }
  }
  return []
}
