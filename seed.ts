import type { Query } from "./db";
import { showcase } from "./site";
import { hashPassword } from "./password";
import { SIZES } from "./settings-defaults";

type Colour = { name: string; code: string; hex: string; images: [string, string][] };
type P = { slug: string; code: string; name: string; description: string; regular: number; sale: number | null; flags: string[]; colours: Colour[] };

const CATALOGUE: P[] = [
  {
    slug: "namma-ooru-tee", code: "NAM", name: "Namma Ooru Oversized Tee", regular: 1499, sale: 1199, flags: ["is_featured", "is_new", "is_trending"],
    description: "Our town, posted. A line-drawn kalasha sits on the chest; the back carries a full Mangaluru postage stamp with its own postmark.",
    colours: [
      { name: "Burgundy", code: "BUR", hex: "#6E0F16", images: [["namma-burgundy-studio-front", "front"], ["namma-burgundy-studio-back", "back, with Mangaluru stamp print"], ["namma-burgundy-studio-chest", "chest print"], ["namma-burgundy-studio-print", "close-up of the stamp print"]] },
      { name: "Cream", code: "CRM", hex: "#EAD9BF", images: [["namma-cream-studio-front", "front"], ["namma-cream-studio-back", "back, with Mangaluru stamp print"], ["namma-cream-studio-chest", "chest print"], ["namma-cream-studio-print", "close-up of the stamp print"]] },
    ],
  },
  {
    slug: "barsa-tee", code: "BAR", name: "Barsa Oversized Tee", regular: 1599, sale: 1299, flags: ["is_featured", "is_new", "is_trending"],
    description: "That feeling of nostalgia. A clouded, storm-toned wash with rain ripples spreading from the hem, front and back.",
    colours: [
      { name: "Umber", code: "UMB", hex: "#4A2A24", images: [["barsa-umber-studio-front", "front"], ["barsa-umber-studio-back", "back"], ["barsa-umber-studio-chest", "chest print"], ["barsa-umber-studio-print", "close-up of the ripple print"]] },
      { name: "Indigo", code: "IND", hex: "#101F7A", images: [["barsa-indigo-chest", "chest print"], ["barsa-indigo-print", "close-up of the ripple print"]] },
    ],
  },
  {
    slug: "vesha-raglan-tee", code: "VES", name: "Vesha Raglan Tee", regular: 1699, sale: null, flags: ["is_featured", "is_limited", "is_new"],
    description: "Stage paint as a chest emblem. Contrast raglan sleeves run from scattered blossoms at the shoulder to a woven-look border at the cuff.",
    colours: [
      { name: "Bone", code: "BON", hex: "#E8D6C3", images: [["vesha-bone-studio-front", "front"], ["vesha-bone-studio-back", "back"], ["vesha-bone-studio-chest", "chest print"], ["vesha-bone-studio-print", "close-up of the cuff border"]] },
      { name: "Black", code: "BLK", hex: "#111111", images: [["vesha-black-studio-front", "front"], ["vesha-black-studio-back", "back"], ["vesha-black-studio-chest", "chest print"], ["vesha-black-studio-print", "close-up of the cuff border"]] },
    ],
  },
  {
    slug: "dakke-raglan-tee", code: "DAK", name: "Dakke Raglan Tee", regular: 1599, sale: 1399, flags: ["is_featured", "is_trending"],
    description: "The harbour on your sleeves. Boats, nets, lighthouses and the morning catch, hand-lined across the raglan, with three fish over the tide at the chest.",
    colours: [
      { name: "Navy", code: "NVY", hex: "#12294F", images: [["dakke-navy-studio-front", "front"], ["dakke-navy-studio-back", "back"], ["dakke-navy-studio-chest", "chest print"], ["dakke-navy-studio-print", "close-up of the sleeve print"]] },
      { name: "Sand", code: "SND", hex: "#C9A67C", images: [["dakke-sand-studio-front", "front"], ["dakke-sand-studio-back", "back"], ["dakke-sand-studio-chest", "chest print"], ["dakke-sand-studio-print", "close-up of the sleeve print"]] },
    ],
  },
];

/** Creates the starting catalogue once, and the first admin if none exists. */
export async function seed(q: Query) {
  const log: string[] = [];
  const [done] = await q("select 1 from settings where key = '_seeded'");
  if (!done) {
    const cats: Record<string, number> = {};
    for (const [i, [slug, name, d]] of [
      ["oversized-t-shirts", "Oversized T-shirts", "Dropped shoulders, wide sleeves, full graphics."],
      ["hoodies", "Hoodies", "The first heavyweight layer is in development."],
      ["accessories", "Accessories", "Finishing pieces are in development."],
    ].entries()) {
      const [c] = await q("insert into categories (slug, name, description, sort) values ($1,$2,$3,$4) on conflict (slug) do update set slug = excluded.slug returning id", [slug, name, d, i]);
      cats[slug] = c.id;
    }
    for (const p of [...CATALOGUE].reverse()) {
      const [{ id }] = await q(
        `insert into products (slug, name, description, category_id, gender, regular_price, sale_price, is_featured, is_trending, is_new, is_limited, published)
         values ($1,$2,$3,$4,'unisex',$5,$6,$7,$8,$9,$10,true) returning id`,
        [p.slug, p.name, p.description, cats["oversized-t-shirts"], p.regular, p.sale, ...["is_featured", "is_trending", "is_new", "is_limited"].map((f) => p.flags.includes(f))],
      );
      let sort = 0;
      for (const [ci, c] of p.colours.entries()) {
        const [{ id: colour }] = await q("insert into product_colors (product_id, name, hex, sort) values ($1,$2,$3,$4) returning id", [id, c.name, c.hex, ci]);
        for (const [file, alt] of c.images)
          await q("insert into product_images (product_id, color_id, url, alt, sort) values ($1,$2,$3,$4,$5)", [id, colour, `/seed/${file}.webp`, `${p.name} in ${c.name}, ${alt}`, sort++]);
        for (const size of SIZES)
          await q("insert into variants (product_id, color_id, size, sku, stock) values ($1,$2,$3,$4,10)", [id, colour, size, `GS-${p.code}-${c.code}-${size}`]);
      }
    }
    await q("insert into settings (key, value) values ('_seeded', 'true'::jsonb)");
    log.push("Added 3 categories and 4 products.");
  }
  const [admin] = await q("select 1 from admin_users limit 1");
  if (!admin && !showcase()) {
    const user = process.env.ADMIN_INITIAL_USERNAME, pass = process.env.ADMIN_INITIAL_PASSWORD;
    if (user && pass) {
      await q("insert into admin_users (username, password_hash, must_change_password) values ($1,$2,true)", [user.trim().toUpperCase(), await hashPassword(pass)]);
      log.push(`Created admin ${user.trim().toUpperCase()}. The password must be changed at first sign-in.`);
    } else log.push("No admin created: set ADMIN_INITIAL_USERNAME and ADMIN_INITIAL_PASSWORD, then run this again.");
  }
  return log;
}
