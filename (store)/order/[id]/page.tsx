import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { timingSafeEqual } from "node:crypto";
import { Wordmark } from "@/components/wordmark";
import { dateTime, money, waLink } from "@/lib/format";
import { orderWithItems } from "@/lib/orders";
import { getSettings } from "@/lib/settings";
export const metadata: Metadata = { title: "Your order", robots: { index: false }, referrer: "no-referrer" };
const STEPS = ["Pending", "Confirmed", "Packed", "Shipped", "Delivered"];
const HEAD: Record<string, string> = { Pending: "Order placed", Confirmed: "Order confirmed", Packed: "Packed", Shipped: "On its way", Delivered: "Delivered", Cancelled: "Cancelled" };
export default async function Page({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ t?: string }> }) {
  const { id } = await params, t = Buffer.from(String((await searchParams).t ?? ""));
  const o = await orderWithItems(decodeURIComponent(id).toUpperCase());
  const want = Buffer.from(o?.access_token ?? "");
  if (!o?.placed_at || t.length !== want.length || !timingSafeEqual(t, want)) notFound();
  const s = await getSettings(), at = STEPS.indexOf(o.status), first = o.name.split(" ")[0];
  const row = "flex justify-between gap-4";
  return (
    <div className="wrap pt-10 pb-24 lg:pt-16">
      <div className="in-rise border-b border-ink pb-10"><h1 className="display text-[clamp(2.75rem,10vw,9rem)]">{HEAD[o.status]}</h1>
        <div className="mt-6 flex flex-wrap items-end justify-between gap-6"><p className="max-w-lg text-lg">{o.status === "Pending" ? `Thank you, ${first}. We have your order and will confirm it shortly. Save your order ID to track it.` : o.status === "Cancelled" ? `This order was cancelled, ${first}.${o.payment_status === "Paid" ? " Your refund is being arranged." : ""}` : `Here is the latest on your order, ${first}.`}</p>
          <p><span className="block text-sm text-mute">Order ID</span><span className="label text-xl! select-all">{o.id}</span></p></div></div>
      {at >= 0 && <ol aria-label="Progress" className="grid grid-cols-5 gap-1.5 py-8">{STEPS.map((x, i) => <li key={x} aria-current={i === at ? "step" : undefined}><span className={`block h-1 ${i <= at ? "bg-ink" : "bg-line"}`} /><span className={`label mt-2.5 block text-[.625rem]! sm:text-xs! ${i <= at ? "" : "text-mute"}`}>{x === "Pending" ? "Placed" : x}</span></li>)}</ol>}
      {o.tracking_number && <p className="mb-8 bg-bone p-5">Shipped with {o.courier || "our courier"}, tracking number <strong className="select-all">{o.tracking_number}</strong>. {/^https:\/\//.test(o.tracking_url) && <a className="link" href={o.tracking_url} target="_blank" rel="noopener noreferrer">Follow the parcel</a>}</p>}
      <div className="grid gap-12 pt-4 lg:grid-cols-[1.4fr_1fr] lg:gap-20">
        <section aria-label="Items"><ul className="border-t border-line">{o.items.map((i: any) => <li key={i.id} className="flex gap-5 border-b border-line py-5"><span className="relative block aspect-4/5 w-24 shrink-0 bg-plate">{i.image && <Image src={i.image} alt="" fill sizes="96px" className="object-cover" />}</span><span className="flex-1"><span className="block font-medium">{i.name}</span><span className="text-sm text-mute">{i.color}, {i.size}, qty {i.qty}</span></span><span className="tabular-nums">{money(i.price * i.qty)}</span></li>)}</ul>
          <dl className="ml-auto max-w-xs space-y-1.5 py-6 tabular-nums"><div className={row}><dt>Subtotal</dt><dd>{money(o.subtotal)}</dd></div>{o.discount > 0 && <div className={row}><dt>Discount ({o.discount_code})</dt><dd>−{money(o.discount)}</dd></div>}<div className={row}><dt>Shipping</dt><dd>{o.shipping ? money(o.shipping) : "Free"}</dd></div><div className={`${row} border-t border-ink pt-3`}><dt className="label text-sm!">Total</dt><dd className="label text-lg!">{money(o.total)}</dd></div></dl></section>
        <dl className="space-y-6"><div><dt className="label mb-1">Placed</dt><dd>{dateTime(o.placed_at)}</dd></div><div><dt className="label mb-1">Delivering to</dt><dd>{o.name}<br />{o.address}{o.landmark && <><br />Near {o.landmark}</>}<br />{o.city}, {o.state} {o.pin}<br />{o.phone}</dd></div><div><dt className="label mb-1">Payment</dt><dd>{o.payment_method === "cod" ? "Cash on Delivery" : "Paid online"}, {o.payment_status.toLowerCase()}</dd></div></dl>
      </div>
      <div className="no-print mt-8 flex flex-wrap gap-3"><Link href="/shop" className="btn">Keep shopping <span className="arrow" /></Link>{s.social.whatsapp && <a className="btn btn-line" target="_blank" rel="noopener" href={waLink(s.social.whatsapp, `Hi GENSIBLE, a question about order ${o.id}.`)}>Ask on WhatsApp</a>}</div>
      <Wordmark className="mt-20 hidden h-8 print:block" />
    </div>
  );
}
