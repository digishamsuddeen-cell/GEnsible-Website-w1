import Link from "next/link";
import { Page, Tag, td, th } from "@/components/admin/bits";
import { SalesChart, type Point } from "@/components/admin/chart";
import { requireAdmin } from "@/lib/auth";
import { q } from "@/lib/db";
import { dateTime, money } from "@/lib/format";
import { razorpayReady } from "@/lib/razorpay";
import { getSettings } from "@/lib/settings";
import { sheetsReady } from "@/lib/sheets";
const ist = (d: Date) => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(d);
const back = (n: number) => ist(new Date(Date.now() - n * 86400000));
const LOW = 5;
export default async function Dashboard({ searchParams }: { searchParams: Promise<{ from?: string; to?: string }> }) {
  await requireAdmin();
  const p = await searchParams, ok = (s?: string) => (/^\d{4}-\d{2}-\d{2}$/.test(s ?? "") && !Number.isNaN(Date.parse(s!)) ? s! : null);
  let to = ok(p.to) ?? ist(new Date()), from = ok(p.from) ?? back(29);
  if (from > to) [from, to] = [to, from];
  const span = "placed_at >= ($1::text::date)::timestamp at time zone 'Asia/Kolkata' and placed_at < ($2::text::date + 1)::timestamp at time zone 'Asia/Kolkata'", live = "status <> 'Cancelled' and payment_status <> 'Refunded'";
  const days = Math.round((Date.parse(to) - Date.parse(from)) / 86400000) + 1, unit = days > 92 ? "month" : "day";
  const [[o], [pr], low, recent, series, best, s] = await Promise.all([
    q(`select count(*)::int orders, coalesce(sum(total) filter (where ${live}),0)::int revenue, coalesce(sum(total) filter (where payment_status = 'Paid' and status <> 'Cancelled'),0)::int paid, count(*) filter (where status = 'Pending')::int pending, count(*) filter (where status = 'Delivered')::int done from orders where ${span}`, [from, to]),
    q("select count(*)::int total, count(*) filter (where published)::int live from products"),
    q("select p.id, p.name, k.name as color, v.size, v.stock from variants v join products p on p.id = v.product_id join product_colors k on k.id = v.color_id where v.stock <= $1 order by v.stock, p.name, v.id limit 50", [LOW]),
    q(`select * from orders where ${span} order by placed_at desc limit 8`, [from, to]),
    q(`select to_char(g, 'YYYY-MM-DD') as d, count(o.id)::int orders, coalesce(sum(o.total),0)::int revenue from generate_series(date_trunc('${unit}', $1::text::date::timestamp), $2::text::date::timestamp, interval '1 ${unit}') g left join orders o on date_trunc('${unit}', o.placed_at at time zone 'Asia/Kolkata') = g and o.${span.replace("and placed_at", "and o.placed_at")} and ${live} group by g order by g`, [from, to]),
    q(`select i.name, sum(i.qty)::int qty, sum(i.price * i.qty)::int amount from order_items i join orders o on o.id = i.order_id where o.${span.replace("and placed_at", "and o.placed_at")} and ${live} group by i.name order by 2 desc limit 5`, [from, to]),
    getSettings(),
  ]);
  const points: Point[] = series.map((x) => { const d = new Date(`${x.d}T00:00:00Z`), f = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("en-IN", { ...o, timeZone: "UTC" }).format(d); return { label: f(unit === "day" ? { day: "numeric", month: "short" } : { month: "short", year: "2-digit" }), full: f(unit === "day" ? { dateStyle: "medium" } : { month: "long", year: "numeric" }), orders: x.orders, revenue: x.revenue }; });
  const today = ist(new Date()), presets: [string, string, string][] = [["Today", today, today], ["7 days", back(6), today], ["30 days", back(29), today], ["12 months", back(364), today]];
  const tiles: [string, string, string, string?][] = [["Revenue", money(o.revenue), `${money(o.paid)} already paid`], ["Orders", String(o.orders), "Placed in this period"], ["Pending", String(o.pending), "Waiting for you", "/admin/orders?status=Pending"], ["Completed", String(o.done), "Delivered", "/admin/orders?status=Delivered"], ["Products", String(pr.total), `${pr.live} published`, "/admin/products"], ["Low stock", String(low.length), `Sizes with ${LOW} or fewer`, "#low"]];
  const todo: [boolean, string, string][] = [[s.policies.reviewed, "Review your policies and return window", "/admin/website?s=policies"], [Boolean(s.contact.email || s.contact.phone), "Add contact details", "/admin/website?s=contact"], [Boolean(s.social.whatsapp), "Add your WhatsApp number", "/admin/website?s=social"], [Boolean(s.social.instagram && s.social.facebook), "Add Instagram and Facebook links", "/admin/website?s=social"], [sheetsReady(), "Connect Google Sheets", "/admin/sheets"], [razorpayReady(), "Connect Razorpay for online payment (see SETUP.md)", "/admin/website?s=shipping"]];
  const left = todo.filter((t) => !t[0]);
  return (
    <Page title="Dashboard">
      <form className="mb-6 flex flex-wrap items-end gap-2">{presets.map(([n, f, t]) => <Link key={n} href={`/admin?from=${f}&to=${t}`} aria-current={f === from && t === to ? "true" : undefined} className="pill">{n}</Link>)}
        <label className="text-sm">From<input type="date" name="from" defaultValue={from} key={`f${from}`} className="field ml-2 inline-block h-10 min-h-0! w-auto! px-3!" /></label><label className="text-sm">to<input type="date" name="to" defaultValue={to} key={`t${to}`} className="field ml-2 inline-block h-10 min-h-0! w-auto! px-3!" /></label><button className="pill">Apply</button></form>
      <div className="grid grid-cols-2 border-t border-l border-line sm:grid-cols-3 xl:grid-cols-6">{tiles.map(([n, v, h, l]) => { const c = <><span className="text-sm">{n}</span><span className="display my-2 block text-3xl">{v}</span><span className="text-sm text-mute">{h}</span></>; const k = "block border-r border-b border-line p-5"; return l ? <Link key={n} href={l} className={`${k} hover:bg-bone`}>{c}</Link> : <div key={n} className={k}>{c}</div>; })}</div>
      {left.length > 0 && <section className="mt-8 bg-bone p-6"><h2 className="label mb-3 text-sm!">Before you launch</h2><ul className="space-y-1.5">{left.map(([, t, h]) => <li key={t}><Link href={h} className="link">{t}</Link></li>)}</ul></section>}
      <section className="mt-12"><h2 className="label mb-4 text-base!">Revenue by {unit}</h2><SalesChart data={points} /><p className="mt-2 text-sm text-mute">Cancelled and refunded orders are left out.</p></section>
      <div className="mt-12 grid gap-12 xl:grid-cols-[1.6fr_1fr]">
        <section className="min-w-0"><div className="mb-2 flex justify-between"><h2 className="label text-base!">Recent orders</h2><Link href="/admin/orders" className="link text-sm">All orders</Link></div>
          {recent.length ? <div className="overflow-x-auto"><table className="w-full"><thead><tr className="border-b border-ink"><th className={th}>Order</th><th className={th}>Customer</th><th className={th}>Total</th><th className={th}>Status</th></tr></thead><tbody>{recent.map((r) => <tr key={r.id} className="border-b border-line"><td className={td}><Link href={`/admin/orders/${r.id}`} className="link whitespace-nowrap">{r.id}</Link><span className="block text-sm text-mute">{dateTime(r.placed_at)}</span></td><td className={td}>{r.name}<span className="block text-sm text-mute">{r.city}</span></td><td className={`${td} tabular-nums`}>{money(r.total)}</td><td className={td}><Tag>{r.status}</Tag></td></tr>)}</tbody></table></div> : <p className="border-t border-line py-6 text-mute">No orders in this period.</p>}</section>
        <div className="space-y-10"><section><h2 className="label mb-2 text-base!">Top styles</h2><ul className="border-t border-ink">{best.length ? best.map((b) => <li key={b.name} className="flex justify-between gap-4 border-b border-line py-3"><span>{b.name}</span><span className="shrink-0 tabular-nums">{b.qty} sold, {money(b.amount)}</span></li>) : <li className="py-4 text-mute">Nothing sold in this period.</li>}</ul></section>
          <section id="low"><h2 className="label mb-2 text-base!">Low stock</h2><ul className="max-h-96 overflow-auto border-t border-ink">{low.length ? low.map((l, i) => <li key={i} className="border-b border-line"><Link href={`/admin/products/${l.id}`} className="flex justify-between gap-4 py-3 hover:bg-bone"><span>{l.name}, {l.color}, {l.size}</span><span className={`shrink-0 tabular-nums ${l.stock === 0 ? "font-semibold text-[#b3261e]" : ""}`}>{l.stock === 0 ? "Sold out" : `${l.stock} left`}</span></Link></li>) : <li className="py-4 text-mute">Every size has more than {LOW} in stock.</li>}</ul></section></div>
      </div>
    </Page>
  );
}
