import { z } from "zod";
import { json, fail, post } from "@/lib/http";
import { q } from "@/lib/db";
import { showcase } from "@/lib/site";
export const POST = post("subscribe", 6, async (b) => {
  if (showcase()) return fail("Email sign-up is not open yet. Please come back soon.", 503);
  const r = z.object({ email: z.email().max(200), topic: z.string().max(80).regex(/^[a-z0-9-]+$/) }).safeParse({ email: b?.email, topic: b?.topic ?? "newsletter" });
  if (!r.success) return fail("Enter a valid email address.", 422);
  await q("insert into subscribers (email, topic) values ($1,$2) on conflict do nothing", [r.data.email.toLowerCase(), r.data.topic]);
  return json({ ok: true });
});
