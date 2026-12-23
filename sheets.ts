import "server-only";
import { q } from "./db";

export const sheetsReady = () => Boolean(process.env.GOOGLE_SHEETS_WEBHOOK_URL && process.env.GOOGLE_SHEETS_SECRET);

const stamp = (d: Date) => new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Kolkata", day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit", hour12: false }).format(d).replace(",", "");

export function sheetRows(o: any, items: any[]) {
  return items.map((i, n) => ({
    "Order ID": o.id, "Date & Time": stamp(new Date(o.placed_at)), "Customer Name": o.name, "Phone Number": o.phone, Email: o.email,
    "Product Name": i.name, SKU: i.sku, Size: i.size, Colour: i.color, Quantity: i.qty, "Product Price": i.price,
    // Order-level amounts sit on the first row only, so a column total is correct.
    "Shipping Charge": n === 0 ? o.shipping : "", "Total Amount": n === 0 ? o.total : "",
    Address: [o.address, o.landmark && `Landmark: ${o.landmark}`].filter(Boolean).join(", "), City: o.city, State: o.state, "PIN Code": o.pin,
    "Payment Method": o.payment_method === "cod" ? "Cash on Delivery" : "Razorpay", "Payment Status": o.payment_status, "Order Status": o.status,
  }));
}

async function post(rows: unknown[]) {
  const res = await fetch(process.env.GOOGLE_SHEETS_WEBHOOK_URL!, {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ secret: process.env.GOOGLE_SHEETS_SECRET, rows }), signal: AbortSignal.timeout(25_000), cache: "no-store",
  });
  const text = await res.text();
  let body: any = null;
  try { body = JSON.parse(text); } catch {}
  if (!body) throw new Error(`Google returned a web page instead of a result (HTTP ${res.status}). Check that the web app is deployed with access set to Anyone.`);
  if (!body.ok) throw new Error(String(body.error ?? "Rejected by the sheet script").slice(0, 300));
}

/** Sends one order. A short lease stops two servers writing the same order at once. */
export async function syncOrder(id: string): Promise<boolean> {
  if (!sheetsReady()) return false;
  const [o] = await q("update orders set sheet_lock_until = now() + interval '60 seconds' where id = $1 and placed_at is not null and (sheet_lock_until is null or sheet_lock_until < now()) returning *", [id]);
  if (!o) return false;
  const items = await q("select * from order_items where order_id = $1 order by id", [id]);
  try {
    await post(sheetRows(o, items));
    const [after] = await q("update orders set synced_rev = $2, sheet_synced_at = now(), sheet_attempts = 0, sheet_error = null, sheet_lock_until = null where id = $1 returning rev", [id, o.rev]);
    return after.rev > o.rev ? syncOrder(id) : true;
  } catch (e) {
    const message = (e as Error).name === "TimeoutError" ? "Google Sheets did not respond in time." : (e as Error).message;
    console.error("[sheets]", id, message);
    // 1, 2, 4 ... minutes, up to 6 hours. Never gives up.
    await q("update orders set sheet_attempts = sheet_attempts + 1, sheet_error = $2, sheet_lock_until = null, sheet_next_at = now() + make_interval(mins => least(360, power(2, least(sheet_attempts, 9))::int)) where id = $1", [id, message]);
    return false;
  }
}

export async function retryDue(limit = 10, force = false) {
  if (!sheetsReady()) return { sent: 0, failed: 0 };
  const rows = await q("select id from orders where placed_at is not null and synced_rev < rev and ($1::boolean or sheet_next_at <= now()) order by placed_at limit $2", [force, limit]);
  let sent = 0, failed = 0;
  for (const r of rows) (await syncOrder(r.id)) ? sent++ : failed++;
  return { sent, failed };
}

export const syncState = (o: any): "Synced" | "Failed" | "Waiting" | "Not connected" =>
  o.synced_rev >= o.rev ? "Synced" : !sheetsReady() ? "Not connected" : o.sheet_error ? "Failed" : "Waiting";
