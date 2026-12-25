import type { D1Database } from '@cloudflare/workers-types'
import { bindings } from './cloudflare'

export type Database = D1Database

/** Cloudflare D1. Null when no database is connected, and then accounts and feedback stay off. */
export function database(): Database | null {
  return bindings().DB ?? null
}
