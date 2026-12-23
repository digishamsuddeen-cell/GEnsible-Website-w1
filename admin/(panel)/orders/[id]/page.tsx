import Link from "next/link";
import { notFound } from "next/navigation";
import { refundedAction, syncAction, updateOrderAction } from "../../../actions";
import { F, Page, Tag } from "@/components/admin/bits";
import { ActButton, ActionForm } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/auth";
import { dateTime, money, ORDER_STATUSES, waLink } from "@/lib/format";
import { orderWithItems } from "@/lib/orders";
import { syncState } from "@/lib/sheets";

const row = "flex justify-between gap-4";

export default async function Order({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const o = await orderWithItems((await params).id);
  if (!o?.placed_at) notFound();
  const first = o.name.split(" ")[0];
  const say: Record<string, string> = {
    Pending: `Hi ${first}, thank you for your GENSIBLE order ${o.id} for ${money(o.total)}. Please reply YES to confirm your delivery address: ${o.address}, ${o.city} ${o.pin}.`,
    Confirmed: `Hi ${first}, your GENSIBLE order ${o.id} is confirmed. We are getting it ready.`,
    Packed: `Hi ${first}, your GENSIBLE order ${o.id} is packed and will ship soon.`,
    Shipped: `Hi ${first}, your GENSIBLE order ${o.id} has shipped.${o.tracking_number ? ` ${o.courier} tracking number: ${o.tracking_number}. ${o.tracking_url}` : ""}`.trim(),
    Delivered: `Hi ${first}, your GENSIBLE order ${o.id} was delivered. We hope you like it.`,
    Cancelled: `Hi ${first}, your GENSIBLE order ${o.id} has been cancelled.`,
  };
  const refundDue = o.status === "Cancelled" && o.payment_method === "razorpay" && o.payment_status === "Paid";
  return (
    <Page title={o.id} actions={<><Link className="pill" href={`/admin/orders/${o.id}/invoice`}>Invoice</Link><a className="pill" target="_blank" rel="noopener" href={waLink(o.phone, say[o.status])}>WhatsApp {first}</a></>}>
      <div className="mb-8 flex flex-wrap items-center gap-3"><Tag>{o.status}</Tag><span>{dateTime(o.placed_at)}</span><span className="text-mute">{o.payment_method === "cod" ? "Cash on Delivery" : "Razorpay"}, {o.payment_status.toLowerCase()}</span></div>
      <div className="grid gap-12 xl:grid-cols-[1.4fr_1fr]">
        <div className="min-w-0 space-y-10">
          <section>
            <ul className="border-t border-ink">{o.items.map((i: any) => (
              <li key={i.id} className="flex gap-4 border-b border-line py-4">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {i.image && <img src={i.image} alt="" className="h-20 w-16 bg-plate object-cover" />}
                <div className="flex-1"><p className="font-medium">{i.name}</p><p className="text-sm text-mute">{i.color}, {i.size}. SKU {i.sku}</p></div>
                <p className="text-right tabular-nums">{i.qty} × {money(i.price)}<br /><strong>{money(i.qty * i.price)}</strong></p>
              </li>))}</ul>
            <dl className="ml-auto max-w-xs space-y-1 py-4 tabular-nums">
              <div className={row}><dt>Subtotal</dt><dd>{money(o.subtotal)}</dd></div>
              {o.discount > 0 && <div className={row}><dt>Discount {o.discount_code}</dt><dd>−{money(o.discount)}</dd></div>}
              <div className={row}><dt>Shipping</dt><dd>{money(o.shipping)}</dd></div>
              <div className={`${row} border-t border-ink pt-2 font-semibold`}><dt>Total</dt><dd>{money(o.total)}</dd></div>
            </dl>
          </section>
          <section>
            <h2 className="label mb-4 text-base!">Manage</h2>
            {refundDue && <p className="mb-4 border border-ink p-4">This order was paid online. Refund payment <strong className="break-all">{o.razorpay_payment_id}</strong> in your Razorpay dashboard, then <ActButton act={refundedAction.bind(null, o.id)}>mark it as refunded</ActButton>.</p>}
            <ActionForm action={updateOrderAction} submit="Update order" className="grid gap-4 sm:grid-cols-2">
              <input type="hidden" name="id" value={o.id} />
              <F label="Status" hint="Cancelling puts the items back in stock."><select name="status" className="field" defaultValue={o.status}>{ORDER_STATUSES.map((s) => <option key={s}>{s}</option>)}</select></F>
              <F label="Courier"><input name="courier" className="field" defaultValue={o.courier} maxLength={80} /></F>
              <F label="Tracking number"><input name="tracking_number" className="field" defaultValue={o.tracking_number} maxLength={80} /></F>
              <F label="Tracking link"><input name="tracking_url" type="url" className="field" placeholder="https://" defaultValue={o.tracking_url} maxLength={500} /></F>
              <div className="sm:col-span-2"><F label="Private note" hint="Only visible here."><textarea name="internal_note" rows={3} className="field" defaultValue={o.internal_note} maxLength={2000} /></F></div>
            </ActionForm>
          </section>
        </div>
        <div className="space-y-10">
          <section><h2 className="label mb-3 text-base!">Customer</h2>
            <address className="space-y-1 border-t border-ink pt-4 not-italic"><p className="font-medium">{o.name}</p><p><a className="link" href={`tel:+91${o.phone}`}>+91 {o.phone}</a></p><p><a className="link break-all" href={`mailto:${o.email}`}>{o.email}</a></p>
              <p className="pt-3">{o.address}{o.landmark && <><br />Landmark: {o.landmark}</>}<br />{o.city}, {o.state} {o.pin}</p></address></section>
          <section><h2 className="label mb-3 text-base!">Google Sheets</h2>
            <div className="space-y-2 border-t border-ink pt-4"><p><Tag>{syncState(o)}</Tag> {o.sheet_synced_at && <span className="text-sm text-mute">Last sent {dateTime(o.sheet_synced_at)}</span>}</p>{o.sheet_error && <p className="text-sm text-[#b3261e]">{o.sheet_error}</p>}<ActButton act={syncAction.bind(null, o.id)}>Send now</ActButton></div></section>
          <section><h2 className="label mb-3 text-base!">History</h2>
            <ol className="border-t border-ink">{o.events.map((e: any) => <li key={e.id} className="border-b border-line py-3"><p>{e.message}</p><p className="text-sm text-mute">{dateTime(e.created_at)}</p></li>)}</ol></section>
        </div>
      </div>
    </Page>
  );
}
