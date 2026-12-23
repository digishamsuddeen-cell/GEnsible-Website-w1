import { notFound } from "next/navigation";
import { ProductEditor, type EditorProduct } from "@/components/admin/product-editor";
import { requireAdmin } from "@/lib/auth";
import { q } from "@/lib/db";
import { SIZES } from "@/lib/settings-defaults";

export default async function Edit({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params, cats = await q<{ id: number; name: string }>("select id, name from categories order by sort, id");
  if (id === "new") return <ProductEditor key="new" stamp="new" cats={cats} initial={{ id: null, name: "", slug: "", description: "", details: "", categoryId: cats[0]?.id ?? null, gender: "unisex", regular: "", sale: "", isFeatured: false, isTrending: false, isNew: true, isLimited: false, published: false, colors: [], images: [] }} />;
  if (!/^\d{1,9}$/.test(id)) notFound();
  const [p] = await q("select * from products where id = $1", [Number(id)]);
  if (!p) notFound();
  const [colors, images, variants] = await Promise.all([
    q("select * from product_colors where product_id = $1 order by sort, id", [p.id]),
    q("select * from product_images where product_id = $1 order by sort, id", [p.id]),
    q("select * from variants where product_id = $1 order by id", [p.id]),
  ]);
  const rank = (s: string) => ((SIZES as readonly string[]).indexOf(s) + 100) % 100;
  const initial: EditorProduct = {
    id: p.id, name: p.name, slug: p.slug, description: p.description, details: p.details, categoryId: p.category_id, gender: p.gender, regular: String(p.regular_price), sale: p.sale_price ? String(p.sale_price) : "",
    isFeatured: p.is_featured, isTrending: p.is_trending, isNew: p.is_new, isLimited: p.is_limited, published: p.published,
    colors: colors.map((c) => ({ key: `c${c.id}`, id: c.id, name: c.name, hex: c.hex, sizes: variants.filter((v) => v.color_id === c.id).sort((a, b) => rank(a.size) - rank(b.size)).map((v) => ({ id: v.id, size: v.size, sku: v.sku, stock: String(v.stock), was: v.stock })) })),
    images: images.map((i) => ({ url: i.url, alt: i.alt, colorKey: i.color_id ? `c${i.color_id}` : null })),
  };
  return <ProductEditor key={p.id} stamp={String(new Date(p.updated_at).getTime())} cats={cats} initial={initial} />;
}
