import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";

const API = process.env.RAZORPAY_API_URL ?? "https://api.razorpay.com/v1";
export const razorpayReady = () => Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET);
export const razorpayKeyId = () => process.env.RAZORPAY_KEY_ID ?? "";

async function call(path: string, init?: RequestInit) {
  const auth = Buffer.from(`${process.env.RAZORPAY_KEY_ID}:${process.env.RAZORPAY_KEY_SECRET}`).toString("base64");
  const res = await fetch(`${API}${path}`, { ...init, headers: { Authorization: `Basic ${auth}`, "Content-Type": "application/json" }, signal: AbortSignal.timeout(15_000), cache: "no-store" });
  const body = await res.json().catch(() => null);
  if (!res.ok) throw new Error(`Razorpay ${res.status}: ${body?.error?.description ?? "request failed"}`);
  return body;
}

export async function createGatewayOrder(receipt: string, rupees: number): Promise<string> {
  const o = await call("/orders", { method: "POST", body: JSON.stringify({ amount: rupees * 100, currency: "INR", receipt, payment_capture: 1, notes: { order_id: receipt } }) });
  return o.id;
}

/** The successful payment on a gateway order, if there is one. */
export async function findPaidPayment(gatewayOrderId: string): Promise<string | null> {
  const r = await call(`/orders/${encodeURIComponent(gatewayOrderId)}/payments`);
  return r.items?.find((p: any) => p.status === "captured")?.id ?? null;
}

function matches(payload: string, signature: string, secret: string | undefined) {
  if (!secret || !signature) return false;
  const want = Buffer.from(createHmac("sha256", secret).update(payload).digest("hex"));
  const got = Buffer.from(signature);
  return want.length === got.length && timingSafeEqual(want, got);
}
export const checkoutSignatureOk = (orderId: string, paymentId: string, sig: string) => matches(`${orderId}|${paymentId}`, sig, process.env.RAZORPAY_KEY_SECRET);
export const webhookSignatureOk = (raw: string, sig: string) => matches(raw, sig, process.env.RAZORPAY_WEBHOOK_SECRET);
