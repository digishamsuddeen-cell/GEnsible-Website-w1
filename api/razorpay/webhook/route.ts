import { after } from "next/server";
import { confirmPayment } from "@/lib/orders";
import { webhookSignatureOk } from "@/lib/razorpay";
import { syncOrder } from "@/lib/sheets";
// Razorpay calls this directly, so a payment still counts if the shopper closes the tab.
export async function POST(req: Request) {
  const raw = await req.text();
  if (!webhookSignatureOk(raw, req.headers.get("x-razorpay-signature") ?? "")) return new Response("bad signature", { status: 400 });
  const event = JSON.parse(raw);
  const payment = event.payload?.payment?.entity;
  if ((event.event === "payment.captured" || event.event === "order.paid") && payment?.order_id) {
    const o = await confirmPayment(payment.order_id, payment.id);
    if (o) after(() => syncOrder(o.id));
  }
  return new Response("ok");
}
