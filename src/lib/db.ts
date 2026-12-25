import { AsyncLocalStorage } from 'node:async_hooks'
import { mkdir, readdir, readFile } from 'node:fs/promises'
import path from 'node:path'
import { PGlite } from '@electric-sql/pglite'
import pg from 'pg'

/** The connection of the request being handled, opened by its first query. */
type Connection = { client?: Promise<pg.Client> }
const requestConnection = new AsyncLocalStorage<Connection>()
let local: Promise<PGlite> | undefined

function databaseUrl(): string {
  return process.env.DATABASE_URL?.trim() ?? ''
}

/** Cloudflare has no disk for the local database, so accounts there need DATABASE_URL. */
export function databaseConfigured(): boolean {
  return databaseUrl() !== '' || globalThis.navigator?.userAgent !== 'Cloudflare-Workers'
}

async function connect(): Promise<pg.Client> {
  const client = new pg.Client({
    connectionString: databaseUrl(),
    connectionTimeoutMillis: 10_000,
  })
  // Without a listener, a connection that drops would stop the whole server.
  client.on('error', (error) => console.error('Database connection lost:', error.message))
  await client.connect()
  return client
}

/**
 * Runs one request with its own database connection and closes it at the end.
 * Cloudflare Workers cannot use a connection that an earlier request opened.
 */
export async function withDatabase<T>(work: () => Promise<T>): Promise<T> {
  const connection: Connection = {}
  try {
    return await requestConnection.run(connection, work)
  } finally {
    const client = await connection.client?.catch(() => undefined)
    await client?.end().catch(() => undefined)
  }
}

export async function sql<T = Record<string, unknown>>(
  text: string,
  params: unknown[] = [],
): Promise<T[]> {
  if (databaseUrl() !== '') {
    const connection = requestConnection.getStore()
    if (!connection) return withDatabase(() => sql<T>(text, params))
    connection.client ??= connect()
    return (await (await connection.client).query(text, params)).rows as T[]
  }
  local ??= startLocal().catch((error: unknown) => {
    local = undefined
    throw error
  })
  return (await (await local).query<T>(text, params)).rows
}

async function startLocal(): Promise<PGlite> {
  const dataDir =
    process.env.PGLITE_DATA_DIR?.trim() ||
    path.join(process.cwd(), '.data', 'pglite')
  await mkdir(dataDir, { recursive: true })
  const db = new PGlite(dataDir)
  await db.exec(`
    create table if not exists schema_migrations (
      name text primary key,
      applied_at timestamptz not null default now()
    )
  `)
  const done = new Set(
    (
      await db.query<{ name: string }>('select name from schema_migrations')
    ).rows.map((row) => row.name),
  )
  const files = (await readdir('migrations').catch(() => []))
    .filter((f) => f.endsWith('.sql'))
    .sort()
  for (const file of files) {
    if (done.has(file)) continue
    await db.exec(await readFile(`migrations/${file}`, 'utf8'))
    await db.query('insert into schema_migrations (name) values ($1)', [file])
  }
  return db
}
