import { cookies } from "next/headers";
import { nanoid } from "nanoid";
import { sql, sqlOne } from "./db";

export const GUEST_COOKIE = "pyq_guest_id";

export async function getOrCreateGuestId(): Promise<string> {
  const jar = await cookies();
  const existing = jar.get(GUEST_COOKIE)?.value?.trim();
  if (existing && /^[A-Za-z0-9_-]{8,64}$/.test(existing)) {
    const row = await sqlOne<{ id: string }>(`select id from guest_users where id=$1`, [existing]);
    if (row) {
      await sql(`update guest_users set last_seen_at=now() where id=$1`, [existing]);
      return existing;
    }
  }
  const id = nanoid(21);
  await sql(
    `insert into guest_users (id) values ($1) on conflict (id) do nothing`,
    [id],
  );
  jar.set(GUEST_COOKIE, id, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 400,
  });
  return id;
}

export async function requireGuestId(): Promise<string> {
  return getOrCreateGuestId();
}

export function assertSameOrigin(req: Request): boolean {
  const site = req.headers.get("sec-fetch-site");
  if (site === "same-origin" || site === "none") return true;
  if (site == null) {
    const origin = req.headers.get("origin");
    if (!origin || origin === "null") return false;
    try {
      return new URL(origin).origin === new URL(req.url).origin;
    } catch {
      return false;
    }
  }
  return false;
}
