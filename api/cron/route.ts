import { createHash, timingSafeEqual } from "node:crypto";
import { releaseExpired } from "@/lib/orders";
import { retryDue } from "@/lib/sheets";
export const maxDuration = 60;
const h = (s: string) => createHash("sha256").update(s).digest();
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || !timingSafeEqual(h(req.headers.get("authorization") ?? ""), h(`Bearer ${secret}`))) return new Response("Unauthorized", { status: 401 });
  await releaseExpired();
  return Response.json(await retryDue(40));
}
