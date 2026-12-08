import { getOrCreateGuestId } from "@/lib/guest";
import { json } from "@/lib/http";

export async function GET() {
  const id = await getOrCreateGuestId();
  return json({ id });
}
