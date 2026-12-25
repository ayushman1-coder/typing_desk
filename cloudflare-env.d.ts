import type { D1Database, RateLimit, SendEmail } from '@cloudflare/workers-types'

declare global {
  /** What wrangler.jsonc connects to the Worker. Each one can be missing, so check before use. */
  interface CloudflareEnv {
    DB?: D1Database
    EMAIL?: SendEmail
    LIMIT_ADDRESS?: RateLimit
    LIMIT_PERSON?: RateLimit
    LIMIT_SIGN_IN?: RateLimit
    LIMIT_FEEDBACK?: RateLimit
  }
}
