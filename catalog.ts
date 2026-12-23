import "server-only";
import { cache } from "react";
import { q } from "./db";
import { SIZES } from "./settings-defaults";

export type Card = {
  id: number; slug: string; name: string; gender: string; price: number; regular: number; isNew: boolean; isLimited: boolean; stock: number;
  category: string | null; image: string | null; hover: string | null; alt: string; colors: { id: number; name: string; hex: string; image: string | null; hover: string | null }[];
};

const CARD = `
  select p.id, p.slug, p.name, p.gender, coalesce(p.sale_price, p.regular_price) as price, p.regular_price as regular, p.is_new as "isNew", p.is_limited as "isLimited", c.name as category,
    coalesce((select sum(stock)::int from variants v where v.product_id = p.id), 0) as stock,
    (select url from product_images i where i.product_id = p.id order by sort, id limit 1) as image,
    (select url from product_images i where i.product_id = p.id order by sort, id offset 1 limit 1) as hover,
    coalesce((select alt from product_images i where i.product_id = p.id order by sort, id limit 1), p.name) as alt,
    coalesce((select json_agg(json_build_object('id', k.id, 'name', k.name, 'hex', k.hex,
      'image', (select url from product_images i where i.color_id = k.id order by sort, id limit 1),
      'hover', (select url from product_images i where i.color_id = k.id order by sort, id offset 1 limit 1)) order by k.sort, k.id) from product_colors k where k.product_id = p.id), '[]'::json) as colors
  from products p left join categories c on c.id = p.category_id`;

export type Filters = { category?: string; gender?: string; tag?: string; q?: string; size?: string; colour?: string; sale?: boolean; stock?: boolean; sort?: string; ids?: number[]; limit?: number; page?: number; not?: number };
export const PAGE_SIZE = 24;

export async function listProducts(f: Filters = {}): Promise<{ items: Card[]; total: number }> {
  const where = ["p.published", "(c.id is null or c.visible)"], args: unknown[] = [];
  const add = (sql: string, v: unknown) => { args.push(v); where.push(sql.replaceAll("?", `$${args.length}`)); };
  if (f.category) add("c.slug = ?", f.category);
  if (f.gender === "men" || f.gender === "women") add("p.gender in (?, 'unisex')", f.gender);
  else if (f.gender === "unisex") where.push("p.gender = 'unisex'");
  if (f.tag === "new") where.push("p.is_new");
  if (f.tag === "limited") where.push("p.is_limited");
  if (f.tag === "featured") where.push("p.is_featured");
  if (f.tag === "popular") where.push("(p.is_trending or p.sold_count > 0)");
  if (f.sale) where.push("p.sale_price is not null");
  if (f.ids) add("p.id = any(?::int[])", f.ids);
  if (f.not) add("p.id <> ?", f.not);
  if (f.size) add("exists (select 1 from variants v where v.product_id = p.id and v.size = ? and v.stock > 0)", f.size);
  if (f.stock) where.push("exists (select 1 from variants v where v.product_id = p.id and v.stock > 0)");
  if (f.colour) add("exists (select 1 from product_colors k where k.product_id = p.id and lower(k.name) = lower(?))", f.colour);
  for (const word of (f.q ?? "").trim().split(/\s+/).filter(Boolean).slice(0, 6))
    add("(p.name || ' ' || p.description || ' ' || coalesce(c.name,'') || ' ' || p.gender || ' ' || coalesce((select string_agg(k.name, ' ') from product_colors k where k.product_id = p.id), '')) ilike ?", `%${word.replace(/[\\%_]/g, "\\$&")}%`);
  const order = { "price-asc": "price asc, p.id desc", "price-desc": "price desc, p.id desc", name: "p.name asc", popular: "p.sold_count desc, p.is_trending desc, p.id desc", new: "p.is_new desc, p.created_at desc, p.id desc" }[f.sort ?? (f.tag === "popular" ? "popular" : "new")] ?? "p.is_new desc, p.created_at desc, p.id desc";
  const sql = where.join(" and ");
  const limit = f.limit ?? PAGE_SIZE, offset = ((f.page ?? 1) - 1) * limit;
  const [items, [{ n }]] = await Promise.all([
    q<Card>(`${CARD} where ${sql} order by ${order} limit ${Number(limit)} offset ${Number(offset)}`, args),
    q<{ n: number }>(`select count(*)::int n from products p left join categories c on c.id = p.category_id where ${sql}`, args),
  ]);
  return { items, total: n };
}

export const getCategories = cache(() =>
  q<{ id: number; slug: string; name: string; description: string; count: number }>(
    "select c.id, c.slug, c.name, c.description, (select count(*)::int from products p where p.category_id = c.id and p.published) as count from categories c where visible order by sort, id",
  ));

export const getColourNames = cache(() =>
  q<{ name: string; hex: string }>("select k.name, min(k.hex) hex from product_colors k join products p on p.id = k.product_id where p.published group by k.name order by k.name"));

export type ProductDetail = Awaited<ReturnType<typeof getProduct>>;
export const getProduct = cache(async (slug: string) => {
  const [p] = await q<any>("select p.*, c.name as category, c.slug as category_slug from products p left join categories c on c.id = p.category_id where p.slug = $1 and p.published", [slug]);
  if (!p) return null;
  const [colors, images, variants] = await Promise.all([
    q<{ id: number; name: string; hex: string }>("select id, name, hex from product_colors where product_id = $1 order by sort, id", [p.id]),
    q<{ id: number; color_id: number | null; url: string; alt: string }>("select id, color_id, url, alt from product_images where product_id = $1 order by sort, id", [p.id]),
    q<{ id: number; color_id: number; size: string; sku: string; stock: number }>("select id, color_id, size, sku, stock from variants where product_id = $1", [p.id]),
  ]);
  const rank = (s: string) => { const i = (SIZES as readonly string[]).indexOf(s); return i < 0 ? 99 : i; };
  variants.sort((a, b) => rank(a.size) - rank(b.size) || a.size.localeCompare(b.size));
  return {
    id: p.id as number, slug: p.slug as string, name: p.name as string, description: p.description as string, details: p.details as string, gender: p.gender as string,
    category: p.category as string | null, categorySlug: p.category_slug as string | null, categoryId: p.category_id as number | null,
    price: (p.sale_price ?? p.regular_price) as number, regular: p.regular_price as number, isNew: p.is_new as boolean, isLimited: p.is_limited as boolean, colors, images, variants,
  };
});
