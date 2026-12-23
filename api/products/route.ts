import { z } from "zod";
import { listProducts } from "@/lib/catalog";
import { json, fail, post } from "@/lib/http";
export const POST = post("products", 60, async (b) => {
  const ids = z.array(z.number().int().positive()).max(100).safeParse(b?.ids);
  if (!ids.success) return fail("Those items could not be read.");
  return json({ ok: true, items: (await listProducts({ ids: ids.data, limit: 100 })).items });
});
