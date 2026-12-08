import { connection } from "next/server";
import { requireGuestId } from "@/lib/guest";
import { parseQuestionFilters } from "@/lib/filters";
import { json } from "@/lib/http";
import { countQuestions } from "@/lib/questions";

export async function GET(req: Request) {
  await connection();
  const guestId = await requireGuestId();
  const sp = new URL(req.url).searchParams;
  const filters = parseQuestionFilters(sp, guestId);
  const count = await countQuestions(filters);
  return json({ count });
}
