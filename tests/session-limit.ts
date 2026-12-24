import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import {
  listSessions,
  saveSessions,
  upsertProfile,
  MAX_SESSIONS_PER_ACCOUNT,
} from '../src/lib/account'

/** An account keeps its newest sessions only. Runs against a throwaway local database. */
async function main() {
  process.env.PGLITE_DATA_DIR = mkdtempSync(path.join(tmpdir(), 'typing-desk-'))
  const sub = 'test-cap-user'
  await upsertProfile({ sub, email: 'cap@example.com', name: 'Cap Tester' })

  const base = {
    mode: 'practice',
    durationSec: 30,
    rawWpm: 40,
    netWpm: 35,
    accuracy: 95,
    correctChars: 100,
    incorrectChars: 5,
    totalChars: 105,
    consistency: 90,
    tip: '',
    weakKeys: [] as { key: string; misses: number }[],
  }

  for (let start = 0; start < 220; start += 40) {
    const slice = []
    for (let j = 0; j < 40 && start + j < 220; j++) {
      const i = start + j
      slice.push({ ...base, id: `cap-${i}`, at: 1_700_000_000_000 + i })
    }
    await saveSessions(sub, slice)
  }

  const after = await listSessions(sub, 1000)

  if (after.length > MAX_SESSIONS_PER_ACCOUNT) {
    console.error('FAIL: over cap')
    process.exit(1)
  }
  if (after.length < MAX_SESSIONS_PER_ACCOUNT) {
    console.error('FAIL: expected full cap after 220 inserts')
    process.exit(1)
  }
  if (after[0]?.id !== 'cap-219') {
    console.error('FAIL: newest session missing')
    process.exit(1)
  }
  console.log('session limit PASS')
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
