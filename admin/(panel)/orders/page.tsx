import Link from "next/link";
import { Page, Tag, td, th } from "@/components/admin/bits";
import { ordersWhere } from "@/lib/admin-orders";
import { requireAdmin } from "@/lib/auth";
import { q } from "@/lib/db";
import { dateTime, money, ORDER_STATUSES } from "@/lib/format";
import { syncState } from "@/lib/sheets";

const SIZE = 30;

export default async function Orders({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireAdmin();
  const raw = await searchParams;
  const p = Object.fromEntries(Object.entries(raw).map(([k, v]) => [k, Array.isArray(v) ? v[0] : v])) as Record<string, string | undefined>;
  const { sql, args } = ordersWhere(p), page = Math.min(10000, Math.max(1, Math.floor(Number(p.page)) || 1));
  const [rows, [{ n }]] = await Promise.all([
    q(`select o.*, (select sum(qty)::int from order_items i where i.order_id = o.id) as units from orders o where ${sql} order by placed_at desc limit ${SIZE} offset ${(page - 1) * SIZE}`, args),
    q(`select count(*)::int n from orders o where ${sql}`, args),
  ]);
  const link = (over: Record<string, string>) => {
    const u = new URLSearchParams();
    for (const [k, v] of Object.entries({ q: p.q, status: p.status, from: p.from, to: p.to, ...over })) if (v) u.set(k, v);
    return u.toString();
  };
  return (
    <Page title="Orders" actions={<a className="pill" href={`/api/admin/export/orders?${link({})}`}>Export CSV</a>}>
      <div className="mb-4 flex flex-wrap gap-2">
        {["", ...ORDER_STATUSES].map((s) => <Link key={s} href={`/admin/orders?${link({ status: s })}`} aria-current={(p.status ?? "") === s ? "true" : undefined} className="pill">{s || "All"}</Link>)}
      </div>
      <form className="mb-6 flex flex-wrap items-end gap-2">
        {p.status && <input type="hidden" name="status" value={p.status} />}
        <label className="min-w-56 flex-1"><span className="sr-only">Search orders</span><input className="field h-11 min-h-0!" name="q" type="search" defaultValue={p.q} placeholder="Order ID, name, phone, email, city, PIN or tracking" /></label>
        <label className="text-sm">From<input type="date" name="from" defaultValue={p.from} className="field ml-2 inline-block h-11 min-h-0! w-auto! px-3!" /></label>
        <label className="text-sm">to<input type="date" name="to" defaultValue={p.to} className="field ml-2 inline-block h-11 min-h-0! w-auto! px-3!" /></label>
        <button className="btn min-h-11!">Search</button>
      </form>
      <p className="mb-2 text-sm text-mute">{n} order{n === 1 ? "" : "s"}</p>
      {rows.length ? (
        <div className="overflow-x-auto"><table className="w-full">
          <thead><tr className="border-b border-ink">{["Order", "Customer", "Items", "Total", "Payment", "Status", "Sheet"].map((h) => <th key={h} className={th}>{h}</th>)}</tr></thead>
          <tbody>{rows.map((o) => (
            <tr key={o.id} className="border-b border-line hover:bg-bone">
              <td className={td}><Link href={`/admin/orders/${o.id}`} className="link whitespace-nowrap">{o.id}</Link><span className="block text-sm text-mute">{dateTime(o.placed_at)}</span></td>
              <td className={td}>{o.name}<span className="block text-sm text-mute">{o.phone}, {o.city}</span></td>
              <td className={td}>{o.units}</td>
              <td className={`${td} tabular-nums`}>{money(o.total)}</td>
              <td className={td}>{o.payment_method === "cod" ? "COD" : "Online"}<span className="block text-sm text-mute">{o.payment_status}</span></td>
              <td className={td}><Tag>{o.status}</Tag></td>
              <td className={td}><Tag>{syncState(o)}</Tag></td>
            </tr>))}</tbody>
        </table></div>
      ) : <p className="border-y border-line py-10">{p.q || p.status || p.from || p.to ? <>No orders match. <Link className="link" href="/admin/orders">Clear the search</Link></> : "No orders yet."}</p>}
      {n > SIZE && (
        <nav aria-label="Pages" className="mt-6 flex items-center gap-4">
          {page > 1 && <Link className="pill" href={`/admin/orders?${link({ page: String(page - 1) })}`}>Previous</Link>}
          <span className="text-sm">Page {page} of {Math.ceil(n / SIZE)}</span>
          {page * SIZE < n && <Link className="pill" href={`/admin/orders?${link({ page: String(page + 1) })}`}>Next</Link>}
        </nav>
      )}
    </Page>
  );
}
