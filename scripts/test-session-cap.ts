import {
  listSessions,
  saveSessions,
  trimSessions,
  upsertProfile,
  MAX_SESSIONS_PER_ACCOUNT,
} from '../src/lib/account'

async function main() {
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

  const rows = await listSessions(sub, 1000)
  const extraPrune = await trimSessions(sub, MAX_SESSIONS_PER_ACCOUNT)
  const after = await listSessions(sub, 1000)

  console.log(
    JSON.stringify({
      afterInsertCount: rows.length,
      extraPrune,
      finalCount: after.length,
      cap: MAX_SESSIONS_PER_ACCOUNT,
      newest: after[0]?.id,
      oldestKept: after[after.length - 1]?.id,
    }),
  )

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
  console.log('session-cap PASS')
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
