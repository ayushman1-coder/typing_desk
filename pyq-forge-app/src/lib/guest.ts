import { cookies } from "next/headers";
import { nanoid } from "nanoid";
import { sql, sqlOne } from "./db";

export const GUEST_COOKIE = "pyq_guest_id";

const guestCreateBuckets = new Map<string, { count: number; resetAt: number }>();
const GUEST_CREATE_LIMIT = 5;
const GUEST_CREATE_WINDOW_MS = 60_000;

function guestCreateAllowed(key: string): boolean {
  const now = Date.now();
  const row = guestCreateBuckets.get(key);
  if (!row || row.resetAt <= now) {
    guestCreateBuckets.set(key, { count: 1, resetAt: now + GUEST_CREATE_WINDOW_MS });
    return true;
  }
  if (row.count >= GUEST_CREATE_LIMIT) return false;
  row.count += 1;
  return true;
}

function isGuestId(value: string | undefined | null): value is string {
  return Boolean(value && /^[A-Za-z0-9_-]{8,64}$/.test(value));
}

/** Read existing guest cookie without inserting a row. */
export async function getOptionalGuestId(): Promise<string | null> {
  const jar = await cookies();
  const existing = jar.get(GUEST_COOKIE)?.value?.trim();
  if (!isGuestId(existing)) return null;
  const row = await sqlOne<{ id: string }>(`select id from guest_users where id=$1`, [existing]);
  if (!row) return null;
  await sql(`update guest_users set last_seen_at=now() where id=$1`, [existing]).catch(() => undefined);
  return existing;
}

export async function getOrCreateGuestId(opts?: { clientKey?: string }): Promise<string> {
  const existing = await getOptionalGuestId();
  if (existing) return existing;

  const key = opts?.clientKey?.slice(0, 128) || "anon";
  if (!guestCreateAllowed(key)) {
    throw new GuestQuotaError();
  }

  const jar = await cookies();
  const id = nanoid(21);
  await sql(`insert into guest_users (id) values ($1) on conflict (id) do nothing`, [id]);
  jar.set(GUEST_COOKIE, id, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 400,
  });
  return id;
}

export class GuestQuotaError extends Error {
  status = 429;
  constructor() {
    super("Too many guest sessions from this client. Try again shortly.");
    this.name = "GuestQuotaError";
  }
}

export async function requireGuestId(opts?: { clientKey?: string }): Promise<string> {
  return getOrCreateGuestId(opts);
}

/**
 * CSRF gate for cookie-backed mutations.
 * Allow Sec-Fetch-Site same-origin or none. Refuse other values.
 * When the header is missing (older clients), require a non-null Origin.
 * Do NOT compare Origin to req.url/Host — after publish those carry the
 * provider address, not the public app origin the browser sends.
 */
export function assertSameOrigin(req: Request): boolean {
  const site = req.headers.get("sec-fetch-site");
  if (site === "same-origin" || site === "none") return true;
  if (site === "cross-site" || site === "same-site") return false;

  const origin = req.headers.get("origin");
  return Boolean(origin && origin !== "null");
}

export function clientKeyFromRequest(req: Request): string {
  const fwd = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  const real = req.headers.get("x-real-ip")?.trim();
  return fwd || real || req.headers.get("cf-connecting-ip")?.trim() || "unknown";
}
