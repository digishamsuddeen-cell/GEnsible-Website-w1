import "server-only";
import { randomBytes, randomInt, randomUUID } from "node:crypto";
import { z } from "zod";
import { q, tx, type Query } from "./db";
import { ORDER_STATUSES, STATES, type OrderStatus } from "./format";
import { createGatewayOrder, findPaidPayment, razorpayReady } from "./razorpay";
import { loadSettings } from "./settings";

export const MAX_QTY = 10;
const HOLD_MINUTES = 30;

export const LinesSchema = z.array(z.object({ variantId: z.number().int().positive(), qty: z.number().int().min(1).max(MAX_QTY) })).max(30);
export const CheckoutSchema = z.object({
  items: LinesSchema.min(1, "Your bag is empty."),
  code: z.string().trim().max(40).optional().default(""),
  expectedTotal: z.number().int(),
  idempotencyKey: z.uuid(),
  method: z.enum(["cod", "razorpay"]),
  name: z.string().trim().min(2, "Enter your full name.").max(100),
  phone: z.string().transform((s) => s.replace(/[\s-]/g, "").replace(/^(\+?91|0)(?=\d{10}$)/, "")).pipe(z.string().regex(/^[6-9]\d{9}$/, "Enter a 10-digit Indian mobile number.")),
  email: z.email("Enter a valid email address.").max(200),
  address: z.string().trim().min(8, "Enter your house number, street and area.").max(400),
  landmark: z.string().trim().max(150).optional().default(""),
  city: z.string().trim().min(2, "Enter your city.").max(80),
  state: z.enum(STATES as [string, ...string[]], "Choose your state."),
  pin: z.string().trim().regex(/^[1-9]\d{5}$/, "Enter a 6-digit PIN code."),
});
export type CheckoutInput = z.infer<typeof CheckoutSchema>;
export type Line = { variantId: number; productId: number; slug: string; name: string; sku: string; size: string; color: string; image: string; price: number; regularPrice: number; stock: number; qty: number; available: boolean };
export type Quote = { lines: Line[]; subtotal: number; discount: number; code: string | null; codeError: string | null; shipping: number; freeAbove: number; total: number; payable: boolean };

/** The only place prices are worked out. Nothing sent by the browser is trusted except IDs and quantities. */
export async function quote(items: { variantId: number; qty: number }[], code = "", run: Query = q): Promise<Quote> {
  const merged = new Map<number, number>();
  for (const i of items) merged.set(i.variantId, Math.min(MAX_QTY, (merged.get(i.variantId) ?? 0) + i.qty));
  const rows = merged.size
    ? await run(
        `select v.id, v.sku, v.size, v.stock, c.name as color, p.id as product_id, p.slug, p.name, p.published, p.regular_price, p.sale_price,
           (select url from product_images i where i.product_id = p.id order by (i.color_id = c.id) desc nulls last, i.sort limit 1) as image
         from variants v join product_colors c on c.id = v.color_id join products p on p.id = v.product_id
         where v.id = any($1::int[])`,
        [[...merged.keys()]],
      )
    : [];
  const by = new Map(rows.map((r) => [r.id, r]));
  const lines: Line[] = [];
  for (const [variantId, qty] of merged) {
    const r = by.get(variantId);
    if (!r || !r.published) continue;
    lines.push({ variantId, productId: r.product_id, slug: r.slug, name: r.name, sku: r.sku, size: r.size, color: r.color, image: r.image ?? "", price: r.sale_price ?? r.regular_price, regularPrice: r.regular_price, stock: r.stock, qty, available: r.stock >= qty });
  }
  const s = await loadSettings(run);
  const subtotal = lines.reduce((n, l) => n + l.price * l.qty, 0);
  let discount = 0, codeError: string | null = null, applied: string | null = null;
  if (code.trim() && lines.length) {
    const [d] = await run("select * from discount_codes where code = $1", [code.trim().toUpperCase()]);
    if (!d || !d.active) codeError = "That code is not valid.";
    else if (d.expires_at && new Date(d.expires_at) < new Date()) codeError = "That code has expired.";
    else if (d.max_uses != null && d.used >= d.max_uses) codeError = "That code has been fully used.";
    else if (subtotal < d.min_subtotal) codeError = `Spend ₹${d.min_subtotal.toLocaleString("en-IN")} or more to use this code.`;
    else {
      applied = d.code;
      discount = Math.min(subtotal, d.kind === "percent" ? Math.round((subtotal * Math.min(100, d.amount)) / 100) : d.amount);
    }
  }
  const after = subtotal - discount;
  const shipping = !lines.length || (s.shipping.freeAbove > 0 && after >= s.shipping.freeAbove) ? 0 : s.shipping.flat;
  return { lines, subtotal, discount, code: applied, codeError, shipping, freeAbove: s.shipping.freeAbove, total: after + shipping, payable: lines.length > 0 && lines.every((l) => l.available) };
}

export class OrderError extends Error {
  constructor(message: string, readonly code: "changed" | "stock" | "method" | "gateway" | "invalid" = "invalid") { super(message); }
}

const ALPHABET = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";
function newOrderId() {
  const d = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata", year: "2-digit", month: "2-digit", day: "2-digit" }).format(new Date()).replace(/\D/g, "");
  return `GENSIBLE-${d}-${Array.from({ length: 5 }, () => ALPHABET[randomInt(ALPHABET.length)]).join("")}`;
}
const log = (run: Query, id: string, message: string) => run("insert into order_events (order_id, message) values ($1,$2)", [id, message]);

async function takeStock(run: Query, items: { variant_id: number | null; qty: number }[]) {
  // Fixed order avoids deadlocks between two shoppers buying the same items.
  for (const i of [...items].sort((a, b) => (a.variant_id ?? 0) - (b.variant_id ?? 0))) {
    if (i.variant_id == null) return false;
    const r = await run("update variants set stock = stock - $1 where id = $2 and stock >= $1 returning id", [i.qty, i.variant_id]);
    if (!r.length) return false;
  }
  return true;
}
async function returnStock(run: Query, orderId: string) {
  await run("update variants v set stock = v.stock + i.qty from order_items i where i.order_id = $1 and i.variant_id = v.id", [orderId]);
}
const addSold = (run: Query, orderId: string, sign: 1 | -1) =>
  run("update products p set sold_count = greatest(0, p.sold_count + $2::int * s.n) from (select product_id, sum(qty)::int n from order_items where order_id = $1 group by 1) s where s.product_id = p.id", [orderId, sign]);

export type Placed = { id: string; token: string; total: number; method: "cod" | "razorpay"; gatewayOrderId: string | null; placed: boolean };
const asPlaced = (o: any): Placed => ({ id: o.id, token: o.access_token, total: o.total, method: o.payment_method, gatewayOrderId: o.razorpay_order_id, placed: Boolean(o.placed_at) });

export async function placeOrder(input: CheckoutInput): Promise<Placed> {
  const [dupe] = await q("select * from orders where idempotency_key = $1", [input.idempotencyKey]);
  if (dupe && (dupe.placed_at || (dupe.stock_held && dupe.razorpay_order_id))) return asPlaced(dupe);
  if (dupe) throw new OrderError("This checkout has expired. Please try again.", "changed");

  await releaseExpired();
  const s = await loadSettings();
  if (input.method === "cod" && !s.shipping.codEnabled) throw new OrderError("Cash on Delivery is not available right now.", "method");
  if (input.method === "razorpay" && !razorpayReady()) throw new OrderError("Online payment is not available right now.", "method");

  const id = newOrderId(), token = randomBytes(24).toString("base64url"), cod = input.method === "cod";
  try {
    await tx(async (t) => {
      const now = await quote(input.items, input.code, t);
      if (now.lines.length !== new Set(input.items.map((i) => i.variantId)).size) throw new OrderError("An item in your bag is no longer available. Please review your bag.", "changed");
      const short = now.lines.find((l) => !l.available);
      if (short) throw new OrderError(short.stock ? `Only ${short.stock} left of ${short.name} in ${short.color}, ${short.size}.` : `${short.name} in ${short.color}, ${short.size} has just sold out.`, "stock");
      if (now.total !== input.expectedTotal) throw new OrderError(now.codeError ?? "Prices were updated while you were checking out. Please review the new total.", "changed");
      if (!cod && now.total < 1) throw new OrderError("This order has nothing to pay online. Choose Cash on Delivery.", "method");
      if (!(await takeStock(t, now.lines.map((l) => ({ variant_id: l.variantId, qty: l.qty }))))) throw new OrderError("An item in your bag has just sold out.", "stock");
      if (now.code) {
        const used = await t("update discount_codes set used = used + 1 where code = $1 and active and (max_uses is null or used < max_uses) returning id", [now.code]);
        if (!used.length) throw new OrderError("That code has just been fully used.", "changed");
      }
      await t(
        `insert into orders (id, access_token, idempotency_key, name, phone, email, address, landmark, city, state, pin, subtotal, discount, discount_code, shipping, total, payment_method, payment_status, placed_at)
         values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18, case when $19::boolean then now() end)`,
        [id, token, input.idempotencyKey, input.name, input.phone, input.email.toLowerCase(), input.address, input.landmark, input.city, input.state, input.pin, now.subtotal, now.discount, now.code, now.shipping, now.total, input.method, cod ? "Due on delivery" : "Awaiting payment", cod],
      );
      for (const l of now.lines)
        await t("insert into order_items (order_id, product_id, variant_id, name, sku, size, color, price, qty, image) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)", [id, l.productId, l.variantId, l.name, l.sku, l.size, l.color, l.price, l.qty, l.image]);
      await log(t, id, cod ? "Order placed, Cash on Delivery" : "Checkout started, waiting for payment");
      if (cod) await addSold(t, id, 1);
    });
  } catch (e: any) {
    // Two identical submissions racing: the second returns the first one's order.
    if (e?.code === "23505" && String(e.constraint ?? e.message).includes("idempotency")) {
      const [o] = await q("select * from orders where idempotency_key = $1", [input.idempotencyKey]);
      if (o?.placed_at) return asPlaced(o);
      throw new OrderError("Your order is already being processed. Please wait a moment.", "changed");
    }
    throw e;
  }
  if (!cod) {
    try {
      const gateway = await createGatewayOrder(id, input.expectedTotal);
      await q("update orders set razorpay_order_id = $1 where id = $2", [gateway, id]);
    } catch (e) {
      console.error("[razorpay]", (e as Error).message);
      await release(id, "Payment could not be started");
      throw new OrderError("Online payment could not be started. Please try again or choose another method.", "gateway");
    }
  }
  const [o] = await q("select * from orders where id = $1", [id]);
  return asPlaced(o);
}

/** Gives back stock and discount use for an unpaid checkout. */
async function release(id: string, why: string) {
  await tx(async (t) => {
    const [o] = await t("select stock_held, placed_at, discount_code from orders where id = $1 for update", [id]);
    if (!o || o.placed_at || !o.stock_held) return;
    await returnStock(t, id);
    if (o.discount_code) await t("update discount_codes set used = greatest(0, used - 1) where code = $1", [o.discount_code]);
    await t("update orders set stock_held = false, status = 'Cancelled', payment_status = 'Failed' where id = $1", [id]);
    await log(t, id, why);
  });
}

export async function releaseExpired() {
  const rows = await q("select id, razorpay_order_id from orders where placed_at is null and stock_held and created_at < now() - make_interval(mins => $1) limit 20", [HOLD_MINUTES]);
  for (const o of rows) {
    try {
      // The shopper may have paid and closed the tab before we heard about it.
      const paid = o.razorpay_order_id && razorpayReady() ? await findPaidPayment(o.razorpay_order_id) : null;
      if (paid) await confirmPayment(o.razorpay_order_id, paid);
      else await release(o.id, "Payment was not completed in time. Stock released.");
    } catch (e) { console.error("[orders] expiry check", (e as Error).message); }
  }
}

/** Called only after a signature or the gateway itself has confirmed the payment. Safe to call twice. */
export async function confirmPayment(gatewayOrderId: string, paymentId: string) {
  return tx(async (t) => {
    const [o] = await t("select * from orders where razorpay_order_id = $1 for update", [gatewayOrderId]);
    if (!o) return null;
    if (o.placed_at) return { ...asPlaced(o), fresh: false };
    let note = "";
    if (!o.stock_held) {
      const items = await t<any>("select i.variant_id, i.qty, v.stock from order_items i left join variants v on v.id = i.variant_id where order_id = $1", [o.id]);
      if (items.every((i) => i.variant_id != null && i.stock >= i.qty) && (await takeStock(t, items))) note = "";
      else note = "PAID AFTER THE HOLD EXPIRED AND STOCK IS SHORT. Contact the customer to exchange or refund.";
    }
    await t(
      "update orders set payment_status = 'Paid', status = 'Pending', razorpay_payment_id = $1, placed_at = now(), stock_held = $2, internal_note = $3, rev = rev + 1 where id = $4",
      [paymentId, !note, note, o.id],
    );
    await addSold(t, o.id, 1);
    await log(t, o.id, `Payment received (${paymentId})`);
    if (note) await log(t, o.id, note);
    return { ...asPlaced(o), placed: true, fresh: true };
  });
}

export async function updateOrder(id: string, change: { status: OrderStatus; courier: string; tracking_number: string; tracking_url: string; internal_note: string }) {
  if (!ORDER_STATUSES.includes(change.status)) throw new OrderError("Unknown status.");
  await tx(async (t) => {
    const [o] = await t("select * from orders where id = $1 for update", [id]);
    if (!o?.placed_at) throw new OrderError("This order has not been placed.");
    let held = o.stock_held;
    const was = o.status === "Cancelled", now = change.status === "Cancelled";
    if (!was && now) {
      if (held) await returnStock(t, id);
      held = false;
      await addSold(t, id, -1);
    } else if (was && !now) {
      const items = await t<any>("select variant_id, qty from order_items where order_id = $1", [id]);
      if (!(await takeStock(t, items))) throw new OrderError("There is not enough stock to reopen this order.", "stock");
      held = true;
      await addSold(t, id, 1);
    }
    // Cash is collected at the door, so delivery settles a COD order.
    const pay = o.payment_method === "cod" && ["Due on delivery", "Paid"].includes(o.payment_status) ? (change.status === "Delivered" ? "Paid" : "Due on delivery") : o.payment_status;
    await t(
      "update orders set status=$1, courier=$2, tracking_number=$3, tracking_url=$4, internal_note=$5, stock_held=$6, payment_status=$7, rev=rev+1, sheet_next_at=now(), sheet_attempts=0 where id=$8",
      [change.status, change.courier, change.tracking_number, change.tracking_url, change.internal_note, held, pay, id],
    );
    if (o.status !== change.status) await log(t, id, `Status changed from ${o.status} to ${change.status}`);
    if (change.tracking_number && o.tracking_number !== change.tracking_number) await log(t, id, `Tracking added: ${[change.courier, change.tracking_number].filter(Boolean).join(" ")}`);
  });
}

export async function markRefunded(id: string) {
  const r = await q("update orders set payment_status = 'Refunded', rev = rev + 1, sheet_next_at = now(), sheet_attempts = 0 where id = $1 and payment_status = 'Paid' returning id", [id]);
  if (r.length) await log(q, id, "Marked as refunded");
}

export async function orderWithItems(id: string) {
  const [o] = await q<any>("select * from orders where id = $1", [id]);
  if (!o) return null;
  const [items, events] = await Promise.all([q<any>("select * from order_items where order_id = $1 order by id", [id]), q<any>("select * from order_events where order_id = $1 order by id", [id])]);
  return { ...o, items, events } as any;
}
export const freshKey = () => randomUUID();

/** The shopper closed the payment window. Frees stock straight away unless they did pay. */
export async function abandon(id: string, token: string) {
  const [o] = await q("select id, razorpay_order_id from orders where id = $1 and access_token = $2 and placed_at is null", [id, token]);
  if (!o) return null;
  const paid = o.razorpay_order_id && razorpayReady() ? await findPaidPayment(o.razorpay_order_id).catch(() => null) : null;
  if (paid) return confirmPayment(o.razorpay_order_id, paid);
  await release(o.id, "Customer closed the payment window");
  return null;
}
