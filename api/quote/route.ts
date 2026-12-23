import { json, fail, post } from "@/lib/http";
import { LinesSchema, quote } from "@/lib/orders";
export const POST = post("quote", 120, async (b) => {
  const items = LinesSchema.safeParse(b?.items);
  if (!items.success) return fail("Your bag could not be read.");
  return json({ ok: true, quote: await quote(items.data, String(b.code ?? "").slice(0, 40)) });
});
