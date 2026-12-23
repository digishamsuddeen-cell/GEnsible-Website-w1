import { listProducts } from "@/lib/catalog";
import { json, post } from "@/lib/http";
export const POST = post("search", 90, async (b) => {
  const term = String(b?.q ?? "").trim().slice(0, 80);
  if (term.length < 2) return json({ ok: true, items: [], total: 0 });
  return json({ ok: true, ...(await listProducts({ q: term, limit: 5 })) });
});
