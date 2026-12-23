import { adminOrNull } from "@/lib/auth";
import { fail, json } from "@/lib/http";
import { sameOrigin } from "@/lib/ratelimit";
import { saveImage } from "@/lib/storage";
export const maxDuration = 60;
export async function POST(req: Request) {
  if (!sameOrigin(req) || !(await adminOrNull())) return fail("Sign in again to upload.", 401);
  const buf = Buffer.from(await req.arrayBuffer());
  if (!buf.length || buf.length > 15_000_000) return fail("Choose an image under 15 MB.", 413);
  try { return json({ ok: true, ...(await saveImage(buf)) }); } catch (e) {
    const m = (e as Error).message;
    console.error("[upload]", m);
    return fail(/storage/i.test(m) ? m : "That file could not be read as an image. Use JPG, PNG, WebP or AVIF.", 422);
  }
}
