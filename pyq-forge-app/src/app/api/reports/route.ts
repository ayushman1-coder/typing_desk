import { nanoid } from "nanoid";
import { z } from "zod";
import { sql, sqlOne } from "@/lib/db";
import {
  GuestQuotaError,
  clientKeyFromRequest,
  requireGuestId,
} from "@/lib/guest";
import { json, jsonError, requireSameOrigin } from "@/lib/http";

const schema = z.object({
  questionId: z.string().min(1),
  category: z.string().min(1).max(80),
  details: z.string().max(4000).optional().nullable(),
});

export async function POST(req: Request) {
  const forbidden = requireSameOrigin(req);
  if (forbidden) return forbidden;

  let guestId: string;
  try {
    guestId = await requireGuestId({ clientKey: clientKeyFromRequest(req) });
  } catch (err) {
    if (err instanceof GuestQuotaError) return jsonError(err.message, err.status);
    throw err;
  }
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return jsonError("Invalid JSON body", 400);
  }
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return jsonError("Invalid request", 400, { details: parsed.error.flatten() });
  }

  const q = await sqlOne<{ id: string }>(
    `select id from questions where id=$1`,
    [parsed.data.questionId],
  );
  if (!q) return jsonError("Question not found", 404);

  const id = nanoid(21);
  await sql(
    `insert into question_reports (id, guest_id, question_id, category, details, status)
     values ($1,$2,$3,$4,$5,'open')`,
    [
      id,
      guestId,
      parsed.data.questionId,
      parsed.data.category,
      parsed.data.details ?? null,
    ],
  );

  return json({ ok: true, id }, { status: 201 });
}
