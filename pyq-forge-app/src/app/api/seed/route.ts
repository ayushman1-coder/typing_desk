import { connection } from "next/server";
import { json } from "@/lib/http";

/**
 * Public HTTP seeding is disabled. Database import runs only from deploy-time
 * `scripts/seed.mjs` / migrate — never from anonymous browser or curl callers.
 */
export async function GET() {
  await connection();
  return json({ ok: false, error: "Not found" }, { status: 404 });
}

export async function POST() {
  await connection();
  return json({ ok: false, error: "Not found" }, { status: 404 });
}
