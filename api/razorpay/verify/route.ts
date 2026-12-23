import { after } from "next/server";
import { json, fail, post } from "@/lib/http";
import { confirmPayment } from "@/lib/orders";
import { checkoutSignatureOk } from "@/lib/razorpay";
import { syncOrder } from "@/lib/sheets";
export const POST = post("verify", 30, async (b) => {
  const { razorpay_order_id: o = "", razorpay_payment_id: p = "", razorpay_signature: s = "" } = b ?? {};
  if (!checkoutSignatureOk(String(o), String(p), String(s))) return fail("We could not verify this payment. If money was taken, contact us with your payment ID.", 400);
  const placed = await confirmPayment(String(o), String(p));
  if (!placed) return fail("We could not find the order for this payment.", 404);
  after(() => syncOrder(placed.id));
  return json({ ok: true, id: placed.id, token: placed.token });
});
