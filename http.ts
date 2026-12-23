import "server-only";
import { allow, clientIp, sameOrigin } from "./ratelimit";

export const json = (body: unknown, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
export const fail = (error: string, status = 400, extra: object = {}) => json({ ok: false, error, ...extra }, status);

/** Wraps a public JSON POST: same-origin check, rate limit, body parsing, safe errors. */
export function post(name: string, limit: number, fn: (body: any, req: Request) => Promise<Response>) {
  return async (req: Request) => {
    if (!sameOrigin(req)) return fail("This request came from another site.", 403);
    try {
      if (!(await allow(`${name}:${clientIp(req.headers)}`, limit, 60))) return fail("Too many requests. Wait a minute and try again.", 429);
      const text = await req.text();
      if (text.length > 20_000) return fail("That request is too large.", 413);
      let body: any;
      try { body = JSON.parse(text); } catch { return fail("The request could not be read."); }
      return await fn(body, req);
    } catch (e) {
      console.error(`[${name}]`, e);
      return fail("Something went wrong on our side. Please try again.", 500);
    }
  };
}
