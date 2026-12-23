"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { saveProductAction, type Result } from "@/app/admin/actions";
import { SIZES } from "@/lib/settings-defaults";
import { F, Page } from "./bits";
import { Notice, upload } from "./ui";

type Size = { id: number | null; size: string; sku: string; stock: string; was: number | null };
type Colour = { key: string; id: number | null; name: string; hex: string; sizes: Size[] };
export type EditorProduct = {
  id: number | null; name: string; slug: string; description: string; details: string; categoryId: number | null; gender: string; regular: string; sale: string;
  isFeatured: boolean; isTrending: boolean; isNew: boolean; isLimited: boolean; published: boolean; colors: Colour[]; images: { url: string; alt: string; colorKey: string | null }[];
};
type Flag = "isFeatured" | "isTrending" | "isNew" | "isLimited" | "published";
const num = (s: string) => (/^\d+$/.test(s.trim()) ? Number(s) : null);
const group = "border-t border-ink pt-5 pb-10";
const known = SIZES as readonly string[];
const blank = (size: string): Size => ({ id: null, size, sku: "", stock: "0", was: null });
const small = "field h-10 min-h-0! px-3!";

export function ProductEditor({ initial, stamp, cats }: { initial: EditorProduct; stamp: string; cats: { id: number; name: string }[] }) {
  const [p, setP] = useState(initial), [base, setBase] = useState({ stamp, p: initial });
  const [r, setR] = useState<Result>(null), [busy, start] = useTransition(), [up, setUp] = useState(""), [extra, setExtra] = useState<Record<string, string>>({}), router = useRouter();
  // After a save the server sends new ids and stock. Take them on, but keep the "Saved" message.
  if (base.stamp !== stamp) { setBase({ stamp, p: initial }); setP(initial); }
  const dirty = p !== base.p && !r?.ok;
  useEffect(() => {
    if (!dirty) return;
    const h = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", h);
    return () => window.removeEventListener("beforeunload", h);
  }, [dirty]);

  const edit = (fn: (x: EditorProduct) => EditorProduct) => { setR(null); setP(fn); };
  const set = <K extends keyof EditorProduct>(k: K, v: EditorProduct[K]) => edit((x) => ({ ...x, [k]: v }));
  const colour = (key: string, v: Partial<Colour>) => set("colors", p.colors.map((c) => (c.key === key ? { ...c, ...v } : c)));
  const size = (c: Colour, i: number, v: Partial<Size>) => colour(c.key, { sizes: c.sizes.map((s, n) => (n === i ? { ...s, ...v } : s)) });
  const toggle = (c: Colour, s: string) => colour(c.key, { sizes: c.sizes.some((x) => x.size === s) ? c.sizes.filter((x) => x.size !== s) : [...c.sizes, blank(s)] });
  const addSize = (c: Colour) => { const s = (extra[c.key] ?? "").trim().toUpperCase().slice(0, 12); if (s && !c.sizes.some((x) => x.size === s)) toggle(c, s); setExtra({ ...extra, [c.key]: "" }); };
  const removeColour = (key: string) => edit((x) => ({ ...x, colors: x.colors.filter((k) => k.key !== key), images: x.images.map((i) => (i.colorKey === key ? { ...i, colorKey: null } : i)) }));
  const image = (i: number, v: Partial<EditorProduct["images"][number]>) => set("images", p.images.map((x, n) => (n === i ? { ...x, ...v } : x)));
  const move = (i: number, d: number) => { const a = [...p.images], [m] = a.splice(i, 1); a.splice(i + d, 0, m); set("images", a); };

  async function addImages(files: File[]) {
    setR(null);
    const failed: string[] = [];
    for (const [i, f] of files.entries()) {
      setUp(`Uploading ${i + 1} of ${files.length}`);
      try {
        const x = await upload(f);
        setP((v) => ({ ...v, images: [...v.images, { url: x.url, alt: "", colorKey: v.colors.length === 1 ? v.colors[0].key : null }] }));
      } catch (e) { failed.push(`${f.name}: ${(e as Error).message}`); }
    }
    setUp("");
    if (failed.length) setR({ ok: false, message: failed.join(" ") });
  }
  const save = () => start(async () => {
    const bad = p.colors.flatMap((c) => c.sizes.map((s) => ({ c, s }))).find(({ s }) => num(s.stock) === null);
    if (num(p.regular) === null || (p.sale.trim() && num(p.sale) === null)) return setR({ ok: false, message: "Enter prices as whole rupees, without commas." });
    if (bad) return setR({ ok: false, message: `Enter the stock for ${bad.c.name || "the colour"}, ${bad.s.size} as a whole number.` });
    const x = await saveProductAction({ ...p, regular: num(p.regular), sale: p.sale.trim() ? num(p.sale) : null, colors: p.colors.map((c) => ({ ...c, sizes: c.sizes.map((s) => ({ ...s, stock: num(s.stock) })) })) });
    setR(x);
    if (x?.ok && !p.id) router.replace(`/admin/products/${x.id}`);
  });
  const check = (k: Flag, l: string, h: string) => <label className="flex gap-3"><input type="checkbox" className="mt-1 size-4 accent-ink" checked={p[k]} onChange={(e) => set(k, e.target.checked)} /><span>{l}<span className="block text-sm text-mute">{h}</span></span></label>;

  return (
    <Page title={base.p.id ? base.p.name : "Add product"} actions={base.p.id && base.p.published ? <Link className="pill" target="_blank" href={`/product/${base.p.slug}`}>View in shop</Link> : undefined}>
      <form onSubmit={(e) => { e.preventDefault(); save(); }} className="max-w-5xl">
        <section className={`${group} grid gap-4 sm:grid-cols-2`}>
          <h2 className="label text-base! sm:col-span-2">Details</h2>
          <F label="Product name"><input className="field" value={p.name} maxLength={120} onChange={(e) => set("name", e.target.value)} required /></F>
          <F label="Web address" hint="Left blank, it follows the name."><input className="field" value={p.slug} maxLength={100} onChange={(e) => set("slug", e.target.value)} /></F>
          <div className="sm:col-span-2"><F label="Description"><textarea className="field" rows={4} value={p.description} onChange={(e) => set("description", e.target.value)} /></F></div>
          <div className="sm:col-span-2"><F label="Fabric and fit" hint="Shown as its own section on the product page. Leave blank to hide it."><textarea className="field" rows={3} value={p.details} onChange={(e) => set("details", e.target.value)} /></F></div>
          <F label="Regular price (₹)"><input className="field" inputMode="numeric" value={p.regular} onChange={(e) => set("regular", e.target.value)} required /></F>
          <F label="Discounted price (₹)" hint="Leave blank for no discount."><input className="field" inputMode="numeric" value={p.sale} onChange={(e) => set("sale", e.target.value)} /></F>
          <F label="Category"><select className="field" value={p.categoryId ?? ""} onChange={(e) => set("categoryId", e.target.value ? Number(e.target.value) : null)}><option value="">None</option>{cats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></F>
          <F label="For"><select className="field" value={p.gender} onChange={(e) => set("gender", e.target.value)}><option value="unisex">Unisex</option><option value="men">Men</option><option value="women">Women</option></select></F>
        </section>

        <section className={group}>
          <h2 className="label mb-4 text-base!">Colours, sizes and stock</h2>
          <div className="space-y-6">{p.colors.map((c) => (
            <div key={c.key} className="border border-line p-4 sm:p-5">
              <div className="flex flex-wrap items-end gap-4">
                <F label="Colour name"><input className="field" value={c.name} maxLength={40} onChange={(e) => colour(c.key, { name: e.target.value })} required /></F>
                <F label="Swatch"><input type="color" className="field w-20! p-1.5!" value={c.hex} onChange={(e) => colour(c.key, { hex: e.target.value })} /></F>
                <button type="button" className="link ml-auto text-sm" onClick={() => removeColour(c.key)}>Remove colour</button>
              </div>
              <div className="mt-4 flex flex-wrap items-center gap-2" role="group" aria-label="Sizes offered">
                {[...known, ...c.sizes.map((s) => s.size).filter((s) => !known.includes(s))].map((s) => { const on = c.sizes.some((x) => x.size === s); return <button key={s} type="button" className="pill min-w-11 px-3!" aria-pressed={on} aria-current={on ? "true" : undefined} onClick={() => toggle(c, s)}>{s}</button>; })}
                <input className={`${small} w-32!`} placeholder="Other size" aria-label="Other size" value={extra[c.key] ?? ""} onChange={(e) => setExtra({ ...extra, [c.key]: e.target.value })} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addSize(c); } }} />
                <button type="button" className="pill" disabled={!extra[c.key]?.trim()} onClick={() => addSize(c)}>Add</button>
              </div>
              {c.sizes.length > 0 && (
                <table className="mt-4 w-full max-w-xl">
                  <thead><tr className="text-left text-sm text-mute"><th className="py-1 font-medium">Size</th><th className="font-medium">Stock</th><th className="font-medium">SKU</th></tr></thead>
                  <tbody>{c.sizes.map((s, i) => (
                    <tr key={s.size}><td className="label w-16 py-1">{s.size}</td>
                      <td className="w-28 pr-3"><input className={small} inputMode="numeric" aria-label={`Stock, ${c.name} ${s.size}`} value={s.stock} onChange={(e) => size(c, i, { stock: e.target.value })} /></td>
                      <td><input className={small} placeholder="Made for you" aria-label={`SKU, ${c.name} ${s.size}`} value={s.sku} maxLength={60} onChange={(e) => size(c, i, { sku: e.target.value })} /></td></tr>))}</tbody>
                </table>
              )}
            </div>))}</div>
          <button type="button" className="btn btn-line mt-4 min-h-11!" onClick={() => set("colors", [...p.colors, { key: `n${Date.now()}`, id: null, name: "", hex: "#111111", sizes: known.map(blank) }])}>Add colour</button>
        </section>

        <section className={group}>
          <h2 className="label mb-1 text-base!">Images</h2>
          <p className="mb-4 text-sm text-mute">The first image is the cover. Portrait photos at 4:5 fit best, 2000 pixels tall or more for a sharp zoom.</p>
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{p.images.map((m, i) => (
            <li key={`${m.url}${i}`} className="border border-line">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={m.url} alt="" className="aspect-4/5 w-full bg-plate object-cover" />
              <div className="space-y-2 p-3">
                <select aria-label={`Image ${i + 1}, shown for`} className={`${small} text-sm`} value={m.colorKey ?? ""} onChange={(e) => image(i, { colorKey: e.target.value || null })}><option value="">All colours</option>{p.colors.map((c) => <option key={c.key} value={c.key}>{c.name || "Unnamed colour"}</option>)}</select>
                <input aria-label={`Image ${i + 1}, description`} placeholder="Describe for screen readers" className={`${small} text-sm`} value={m.alt} maxLength={300} onChange={(e) => image(i, { alt: e.target.value })} />
                <div className="flex justify-between text-sm"><button type="button" className="link disabled:opacity-30" disabled={i === 0} onClick={() => move(i, -1)}>Earlier</button><button type="button" className="link disabled:opacity-30" disabled={i === p.images.length - 1} onClick={() => move(i, 1)}>Later</button><button type="button" className="link" onClick={() => set("images", p.images.filter((_, n) => n !== i))}>Remove</button></div>
              </div>
            </li>))}</ul>
          <label className="btn btn-line mt-4 min-h-11! cursor-pointer focus-within:outline-2">{up || "Upload images"}<input type="file" multiple accept="image/*" className="sr-only" disabled={Boolean(up)} onChange={(e) => { const f = [...(e.target.files ?? [])]; e.target.value = ""; if (f.length) addImages(f); }} /></label>
        </section>

        <section className={`${group} grid gap-4 sm:grid-cols-2`}>
          <h2 className="label text-base! sm:col-span-2">Where it appears</h2>
          {check("published", "Published", "Visible in the shop")}{check("isFeatured", "Featured", "In Our collection on the homepage")}{check("isNew", "New arrival", "In New arrivals")}{check("isTrending", "Trending", "In Popular and Best sellers")}{check("isLimited", "Limited edition", "In Limited drops")}
        </section>
        <div className="sticky bottom-0 flex flex-wrap items-center gap-5 border-t border-ink bg-paper py-4"><button className="btn" disabled={busy || Boolean(up)}>{busy ? "Saving" : p.id ? "Save product" : "Add product"}</button><Notice r={r} /></div>
      </form>
    </Page>
  );
}
