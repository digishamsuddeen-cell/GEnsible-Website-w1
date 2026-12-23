import { after } from "next/server";
import { json, post } from "@/lib/http";
import { abandon } from "@/lib/orders";
import { syncOrder } from "@/lib/sheets";
export const POST = post("cancel", 20, async (b) => {
  const paid = await abandon(String(b?.id ?? ""), String(b?.token ?? ""));
  if (paid) after(() => syncOrder(paid.id));
  return json({ ok: true, placed: Boolean(paid) });
});
