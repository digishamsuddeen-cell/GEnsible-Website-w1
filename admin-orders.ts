import "server-only";
import { ORDER_STATUSES } from "./format";
const day = /^\d{4}-\d{2}-\d{2}$/;
/** Shared by the order list and CSV export so both always show the same orders. */
export function ordersWhere(p: Record<string, string | undefined>) {
  const where = ["o.placed_at is not null"], args: unknown[] = [];
  const add = (sql: string, v: unknown) => { args.push(v); where.push(sql.replaceAll("?", `$${args.length}`)); };
  if ((ORDER_STATUSES as readonly string[]).includes(p.status ?? "")) add("o.status = ?", p.status);
  if (p.from && day.test(p.from)) add("o.placed_at >= (?::date)::timestamp at time zone 'Asia/Kolkata'", p.from);
  if (p.to && day.test(p.to)) add("o.placed_at < (?::date + 1)::timestamp at time zone 'Asia/Kolkata'", p.to);
  if (p.sheet === "unsynced") where.push("o.synced_rev < o.rev");
  if (p.q?.trim()) add("(o.id || ' ' || o.name || ' ' || o.phone || ' ' || o.email || ' ' || o.city || ' ' || o.pin || ' ' || o.tracking_number) ilike ?", `%${p.q.trim().replace(/[\\%_]/g, "\\$&")}%`);
  return { sql: where.join(" and "), args };
}
