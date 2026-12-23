import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PrintButton } from "@/components/admin/print";
import { Symbol, Wordmark } from "@/components/wordmark";
import { requireAdmin } from "@/lib/auth";
import { dateOnly, money } from "@/lib/format";
import { orderWithItems } from "@/lib/orders";
import { getSettings } from "@/lib/settings";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  return { title: `Invoice ${(await params).id}` };
}
const row = "flex justify-between gap-4";

export default async function Invoice({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const [o, { contact: c }] = await Promise.all([orderWithItems((await params).id), getSettings()]);
  if (!o?.placed_at) notFound();
  return (
    <div className="max-w-3xl">
      <div className="no-print mb-8 flex flex-wrap items-center gap-4">
        <PrintButton /><Link href={`/admin/orders/${o.id}`} className="link">Back to order</Link>
        {!c.legalName && <p className="w-full text-sm text-mute">Add your business name, address and GSTIN under <Link className="link" href="/admin/website?s=contact">Website, Contact</Link> to show them here.</p>}
      </div>
      <article className="border border-line p-6 sm:p-12 print:border-0 print:p-0">
        <header className="flex flex-wrap justify-between gap-6 border-b border-ink pb-8">
          <div><div className="flex items-center gap-3"><Symbol className="h-8 w-auto" title="" /><Wordmark className="h-5 w-auto" /></div><p className="mt-4 text-sm whitespace-pre-line">{[c.legalName, c.address, c.email, c.phone, c.gstin && `GSTIN ${c.gstin}`].filter(Boolean).join("\n")}</p></div>
          <div className="sm:text-right"><h1 className="display text-3xl">Invoice</h1><p className="mt-3 text-sm">{o.id}<br />{dateOnly(o.placed_at)}</p></div>
        </header>
        <section className="grid gap-8 py-8 text-sm sm:grid-cols-2 print:grid-cols-2">
          <div><h2 className="label mb-2">Deliver to</h2><p>{o.name}<br />{o.address}{o.landmark && <><br />Landmark: {o.landmark}</>}<br />{o.city}, {o.state} {o.pin}<br />+91 {o.phone}</p></div>
          <div><h2 className="label mb-2">Payment</h2><p>{o.payment_method === "cod" ? "Cash on Delivery" : "Razorpay"}<br />{o.payment_status}{o.razorpay_payment_id && <><br />{o.razorpay_payment_id}</>}</p></div>
        </section>
        <table className="w-full text-sm tabular-nums">
          <thead><tr className="border-b border-ink text-left"><th className="py-2">Item</th><th>Qty</th><th className="text-right">Price</th><th className="text-right">Amount</th></tr></thead>
          <tbody>{o.items.map((i: any) => <tr key={i.id} className="border-b border-line"><td className="py-3 pr-3">{i.name}<br /><span className="text-mute">{i.color}, {i.size}. {i.sku}</span></td><td>{i.qty}</td><td className="text-right">{money(i.price)}</td><td className="text-right">{money(i.price * i.qty)}</td></tr>)}</tbody>
        </table>
        <dl className="mt-6 ml-auto max-w-64 space-y-1.5 text-sm tabular-nums">
          <div className={row}><dt>Subtotal</dt><dd>{money(o.subtotal)}</dd></div>
          {o.discount > 0 && <div className={row}><dt>Discount</dt><dd>−{money(o.discount)}</dd></div>}
          <div className={row}><dt>Shipping</dt><dd>{money(o.shipping)}</dd></div>
          <div className={`${row} border-t border-ink pt-2 text-base font-semibold`}><dt>Total</dt><dd>{money(o.total)}</dd></div>
        </dl>
        <p className="mt-10 text-sm text-mute">Prices include applicable taxes.</p>
      </article>
    </div>
  );
}
