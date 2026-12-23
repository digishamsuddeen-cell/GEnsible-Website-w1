import "server-only";
import { q } from "./db";

/** Fixed-window counter kept in the database, so it holds across server instances. */
export async function allow(key: string, max: number, seconds: number) {
  const [row] = await q<{ count: number }>(
    `insert into rate_limits (key, count, reset_at) values ($1, 1, now() + make_interval(secs => $2))
     on conflict (key) do update set
       count = case when rate_limits.reset_at < now() then 1 else rate_limits.count + 1 end,
       reset_at = case when rate_limits.reset_at < now() then excluded.reset_at else rate_limits.reset_at end
     returning count`,
    [key, seconds],
  );
  if (Math.random() < 0.02) await q("delete from rate_limits where reset_at < now()");
  return row.count <= max;
}

export function clientIp(h: Headers) {
  return h.get("x-real-ip") ?? h.get("x-forwarded-for")?.split(",")[0].trim() ?? "local";
}

/** Rejects cross-site posts to JSON endpoints. */
export function sameOrigin(req: Request) {
  const origin = req.headers.get("origin");
  if (!origin) return false;
  try { return new URL(origin).host === (req.headers.get("x-forwarded-host") ?? req.headers.get("host")); } catch { return false; }
}
