import { json, fail, post } from "@/lib/http";
import { q } from "@/lib/db";
export const POST = post("track", 8, async (b) => {
  const id = String(b?.id ?? "").trim().toUpperCase().slice(0, 40), phone = String(b?.phone ?? "").replace(/\D/g, "").slice(-10);
  const [o] = await q("select id, access_token from orders where id = $1 and phone = $2 and placed_at is not null", [id, phone]);
  if (!o) return fail("No order matches that order ID and mobile number.", 404);
  return json({ ok: true, id: o.id, token: o.access_token });
});
