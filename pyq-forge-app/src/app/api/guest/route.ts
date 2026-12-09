import {
  GuestQuotaError,
  assertSameOrigin,
  clientKeyFromRequest,
  getOptionalGuestId,
  getOrCreateGuestId,
} from "@/lib/guest";
import { json, jsonError } from "@/lib/http";

/** Peek at existing guest cookie — never inserts. Cookie is enough; do not echo the id. */
export async function GET() {
  const id = await getOptionalGuestId();
  return json({ hasGuest: Boolean(id) });
}

/** Create a guest session (same-origin only, rate-limited). */
export async function POST(req: Request) {
  if (!assertSameOrigin(req)) {
    return jsonError("Forbidden", 403);
  }
  try {
    const id = await getOrCreateGuestId({ clientKey: clientKeyFromRequest(req) });
    return json({ id });
  } catch (err) {
    if (err instanceof GuestQuotaError) {
      return jsonError(err.message, err.status);
    }
    return jsonError("Could not start guest session", 500);
  }
}
