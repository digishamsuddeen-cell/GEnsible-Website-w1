import { after } from "next/server";
import { json, fail, post } from "@/lib/http";
import { CheckoutSchema, OrderError, placeOrder, quote } from "@/lib/orders";
import { razorpayKeyId } from "@/lib/razorpay";
import { retryDue, syncOrder } from "@/lib/sheets";
import { showcase } from "@/lib/site";
export const maxDuration = 60;
export const POST = post("checkout", 12, async (b) => {
  if (showcase()) return fail("Ordering is not open yet. Nothing has been ordered or charged.", 503);
  const input = CheckoutSchema.safeParse(b);
  if (!input.success) {
    const fields: Record<string, string> = {};
    for (const i of input.error.issues) fields[String(i.path[0])] ??= i.message;
    return fail("Please check the highlighted fields.", 422, { fields });
  }
  try {
    const o = await placeOrder(input.data);
    if (o.placed) {
      after(async () => { await syncOrder(o.id); await retryDue(5); });
      return json({ ok: true, placed: true, id: o.id, token: o.token });
    }
    return json({ ok: true, placed: false, id: o.id, token: o.token, gateway: { key: razorpayKeyId(), orderId: o.gatewayOrderId, amount: o.total * 100 } });
  } catch (e) {
    if (e instanceof OrderError) return fail(e.message, 409, { code: e.code, quote: await quote(input.data.items, input.data.code) });
    throw e;
  }
});
