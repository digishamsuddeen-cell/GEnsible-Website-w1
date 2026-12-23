import { adminOrNull } from "@/lib/auth";
import { q } from "@/lib/db";
import { ordersWhere } from "@/lib/admin-orders";
import { sheetRows } from "@/lib/sheets";
const cell = (v: unknown) => {
  let s = v instanceof Date ? v.toISOString() : String(v ?? "");
  if (typeof v !== "number" && /^[=+\-@\t\r]/.test(s)) s = `'${s}`; // stops spreadsheet formulas hidden in customer text
  return /[",\n\r]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s;
};
export async function GET(req: Request, { params }: { params: Promise<{ kind: string }> }) {
  if (!(await adminOrNull())) return new Response("Sign in to the admin panel first.", { status: 401 });
  const { kind } = await params;
  let rows: any[];
  if (kind === "orders") {
    const { sql, args } = ordersWhere(Object.fromEntries(new URL(req.url).searchParams));
    const orders = await q(`select * from orders o where ${sql} order by placed_at desc`, args);
    const items = await q("select * from order_items where order_id = any($1::text[]) order by id", [orders.map((o) => o.id)]);
    rows = orders.flatMap((o) => sheetRows(o, items.filter((i) => i.order_id === o.id)).map((r) => ({ ...r, Courier: o.courier, "Tracking Number": o.tracking_number })));
  } else if (kind === "subscribers") rows = await q('select email as "Email", topic as "List", created_at as "Joined" from subscribers order by id desc');
  else return new Response("Not found", { status: 404 });
  const heads = rows.length ? Object.keys(rows[0]) : ["No rows"];
  const csv = "\ufeff" + [heads.map(cell).join(","), ...rows.map((r) => heads.map((h) => cell(r[h])).join(","))].join("\r\n");
  return new Response(csv, { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="gensible-${kind}-${new Date().toISOString().slice(0, 10)}.csv"`, "Cache-Control": "no-store" } });
}
