import "server-only";
import { z } from "zod";
import { slugify } from "./format";
import { tx } from "./db";
import type { Settings } from "./settings-defaults";

export class SaveError extends Error {}
const image = z.string().max(600).refine((u) => u === "" || /^\/(seed|media)\/[\w./-]+$/.test(u) || (Boolean(process.env.SUPABASE_URL) && u.startsWith(`${process.env.SUPABASE_URL!.replace(/\/$/, "")}/storage/v1/object/public/`)), "Upload the image here instead of pasting a link.");
const text = (max: number) => z.string().trim().max(max);
const rupees = z.number("Enter a whole number of rupees.").int("Use whole rupees.").min(0).max(1_000_000);

export const ProductInput = z.object({
  id: z.number().int().nullable(), name: text(120).min(2, "Enter a product name."), slug: text(100), description: text(3000), details: text(3000),
  categoryId: z.number().int().nullable(), gender: z.enum(["men", "women", "unisex"]), regular: rupees.min(1, "Enter the regular price."), sale: rupees.min(1).nullable(),
  isFeatured: z.boolean(), isTrending: z.boolean(), isNew: z.boolean(), isLimited: z.boolean(), published: z.boolean(),
  colors: z.array(z.object({ key: z.string(), id: z.number().int().nullable(), name: text(40).min(1, "Name every colour."), hex: z.string().regex(/^#[0-9a-fA-F]{6}$/, "Choose a colour."),
    sizes: z.array(z.object({ id: z.number().int().nullable(), size: text(12).min(1), sku: text(60), stock: z.number("Enter stock as a number.").int().min(0, "Stock cannot be negative.").max(100_000), was: z.number().int().nullable() })) })).min(1, "Add at least one colour."),
  images: z.array(z.object({ url: image.refine(Boolean), alt: text(300), colorKey: z.string().nullable() })).max(60),
}).superRefine((p, c) => {
  if (p.sale !== null && p.sale >= p.regular) c.addIssue({ code: "custom", message: "The discounted price must be lower than the regular price.", path: ["sale"] });
  if (new Set(p.colors.map((k) => k.name.toLowerCase())).size !== p.colors.length) c.addIssue({ code: "custom", message: "Two colours have the same name.", path: ["colors"] });
  if (p.published && !p.images.length) c.addIssue({ code: "custom", message: "Add an image before publishing.", path: ["images"] });
  if (p.published && !p.colors.some((k) => k.sizes.length)) c.addIssue({ code: "custom", message: "Add at least one size before publishing.", path: ["colors"] });
});
export type ProductPayload = z.infer<typeof ProductInput>;

export async function saveProduct(raw: unknown): Promise<number> {
  const r = ProductInput.safeParse(raw);
  if (!r.success) throw new SaveError(r.error.issues[0].message);
  const p = r.data, base = slugify(p.slug || p.name) || "product";
  try {
    return await tx(async (t) => {
      let slug = base;
      for (let n = 2; (await t("select 1 from products where slug = $1 and id <> $2", [slug, p.id ?? 0])).length; n++) slug = `${base}-${n}`;
      const v = [slug, p.name, p.description, p.details, p.categoryId, p.gender, p.regular, p.sale, p.isFeatured, p.isTrending, p.isNew, p.isLimited, p.published];
      const [row] = p.id
        ? await t("update products set slug=$1,name=$2,description=$3,details=$4,category_id=$5,gender=$6,regular_price=$7,sale_price=$8,is_featured=$9,is_trending=$10,is_new=$11,is_limited=$12,published=$13,updated_at=now() where id=$14 returning id", [...v, p.id])
        : await t("insert into products (slug,name,description,details,category_id,gender,regular_price,sale_price,is_featured,is_trending,is_new,is_limited,published) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13) returning id", v);
      if (!row) throw new SaveError("This product was deleted. Go back to the product list.");
      const id: number = row.id;
      await t("delete from product_images where product_id = $1", [id]);
      await t("delete from product_colors where product_id = $1 and not (id = any($2::int[]))", [id, p.colors.flatMap((c) => c.id ?? [])]);
      // Park names and SKUs first, so swapping two of them does not trip the unique rules.
      await t("update product_colors set name = '~' || id where product_id = $1", [id]);
      await t("update variants set sku = '~' || id where product_id = $1", [id]);
      const ids = new Map<string, number>();
      for (const [i, c] of p.colors.entries()) {
        const [k] = c.id ? await t("update product_colors set name=$1,hex=$2,sort=$3 where id=$4 and product_id=$5 returning id", [c.name, c.hex, i, c.id, id]) : await t("insert into product_colors (product_id,name,hex,sort) values ($1,$2,$3,$4) returning id", [id, c.name, c.hex, i]);
        if (!k) throw new SaveError("A colour was changed somewhere else. Reload the page and try again.");
        ids.set(c.key, k.id);
        await t("delete from variants where color_id = $1 and not (id = any($2::int[]))", [k.id, c.sizes.flatMap((s) => s.id ?? [])]);
        for (const s of c.sizes) {
          const sku = (s.sku || `GS-${id}-${slugify(c.name).slice(0, 6)}-${s.size}`).toUpperCase();
          // Apply the difference, so orders placed while this page was open are not undone.
          if (s.id) await t("update variants set size=$1, sku=$2, stock=greatest(0, stock + $3) where id=$4 and color_id=$5", [s.size, sku, s.stock - (s.was ?? s.stock), s.id, k.id]);
          else await t("insert into variants (product_id,color_id,size,sku,stock) values ($1,$2,$3,$4,$5)", [id, k.id, s.size, sku, s.stock]);
        }
      }
      for (const [i, m] of p.images.entries())
        await t("insert into product_images (product_id,color_id,url,alt,sort) values ($1,$2,$3,$4,$5)", [id, m.colorKey ? ids.get(m.colorKey) ?? null : null, m.url, m.alt || p.name, i]);
      return id;
    });
  } catch (e: any) {
    if (e?.code === "23505") throw new SaveError(/sku/i.test(`${e.constraint} ${e.message}`) ? "One of these SKUs already belongs to another product." : "A size is listed twice in one colour.");
    throw e;
  }
}

const href = text(300).refine((u) => u === "" || /^\/(?!\/)/.test(u) || /^https:\/\//.test(u), "Links start with / for this site, or https:// for another.");
const site = (host: string) => text(300).refine((u) => { if (!u) return true; try { const x = new URL(u); return x.protocol === "https:" && (x.hostname === host || x.hostname.endsWith(`.${host}`)); } catch { return false; } }, `Paste the full https://${host}/… link.`);
export const SettingInput: { [K in keyof Settings]: z.ZodType<Settings[K]> } = {
  brand: z.object({ logoUrl: image, announcementOn: z.boolean(), announcement: text(200), marquee: text(300).min(1, "Enter the scrolling text.") }),
  hero: z.object({ tagline: text(80), heading: text(24).min(1, "Enter a heading."), description: text(300), ctaLabel: text(40).min(1, "Enter the button text."), ctaHref: href, slides: z.array(z.object({ image: image.refine(Boolean, "Every slide needs an image."), width: z.number(), height: z.number(), label: text(80).min(1, "Every slide needs a label."), href, tint: z.string().regex(/^#[0-9a-fA-F]{6}$/) })).min(1, "Keep at least one slide.").max(8) }),
  banner: z.object({ on: z.boolean(), wide: z.boolean(), eyebrow: text(60), heading: text(60).min(1, "Enter a heading."), text: text(300), image, ctaLabel: text(40).min(1, "Enter the button text."), href }),
  offer: z.object({ on: z.boolean(), heading: text(60).min(1, "Enter a heading."), text: text(300), description: text(500), image: image.refine(Boolean, "Add the poster."), ctaLabel: text(40).min(1, "Enter the button text."), href }),
  rail: z.object({ on: z.boolean(), heading: text(60).min(1, "Enter a heading."), text: text(200), image: image.refine(Boolean, "Add the phone photo."), wideImage: image.refine(Boolean, "Add the computer photo."), items: z.array(z.object({ name: text(40).min(1, "Every line needs a name."), note: text(120), href })).min(1, "Keep at least one line.").max(4), ctaLabel: text(40).min(1, "Enter the button text."), href }),
  collections: z.object({ cards: z.array(z.object({ title: text(50).min(1, "Every card needs a title."), note: text(100), image, href })).max(3) }),
  story: z.object({ heading: text(60).min(1, "Enter a heading."), body: text(4000), image }),
  social: z.object({ instagram: site("instagram.com"), facebook: site("facebook.com"), whatsapp: text(20).refine((s) => s === "" || /^(91)?[6-9]\d{9}$/.test(s.replace(/\D/g, "")), "Enter a 10-digit Indian WhatsApp number.") }),
  contact: z.object({ email: z.union([z.literal(""), z.email("Enter a valid email address.")]), phone: text(30), address: text(400), hours: text(120), legalName: text(120), gstin: text(15).refine((s) => s === "" || /^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/.test(s), "That does not look like a GSTIN.") }),
  shipping: z.object({ flat: rupees, freeAbove: rupees, codEnabled: z.boolean() }),
  analytics: z.object({ gaId: text(20).refine((s) => s === "" || /^G-[A-Z0-9]+$/.test(s), "A Google Analytics ID looks like G-XXXXXXX."), metaPixelId: text(20).refine((s) => s === "" || /^\d{6,20}$/.test(s), "A Meta Pixel ID is numbers only.") }),
  sizeChart: z.object({ note: text(500), columns: z.array(text(30).min(1)).min(2, "Add at least two columns.").max(8), rows: z.array(z.array(text(20))).min(1, "Add at least one row.").max(20) }).refine((s) => s.rows.every((r) => r.length === s.columns.length), "Every row needs one value for each column."),
  policies: z.object({ reviewed: z.boolean(), privacy: text(20000).min(1), terms: text(20000).min(1), shipping: text(20000).min(1), returns: text(20000).min(1) }),
};
