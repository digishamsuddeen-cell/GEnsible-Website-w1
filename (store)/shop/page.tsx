import type { Metadata } from "next";
import Link from "next/link";
import { ProductCard } from "@/components/store/card";
import { Filters } from "@/components/store/filters";
import { Subscribe } from "@/components/store/subscribe";
import { getCategories, getColourNames, listProducts, PAGE_SIZE } from "@/lib/catalog";
import { SIZES } from "@/lib/settings-defaults";

type SP = Promise<Record<string, string | string[] | undefined>>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)?.slice(0, 80);
const TAGS: Record<string, string> = { new: "New arrivals", popular: "Popular", limited: "Limited drops", featured: "Our collection" };
const GENDER: Record<string, string> = { men: "Men", women: "Women", unisex: "Unisex" };

async function read(sp: SP) {
  const p = await sp, g = (k: string) => one(p[k]), cats = await getCategories();
  const cat = cats.find((c) => c.slug === g("category"));
  const title = g("q") ? `“${g("q")}”` : cat?.name ?? TAGS[g("tag") ?? ""] ?? GENDER[g("gender") ?? ""] ?? "The collection";
  return { g, cats, cat, title };
}
export async function generateMetadata({ searchParams }: { searchParams: SP }): Promise<Metadata> {
  const { g, cat, title } = await read(searchParams);
  return { title, description: cat?.description || "Shop GENSIBLE oversized tees and raglans. Filter by size, colour and price.", robots: g("q") ? { index: false } : undefined, alternates: { canonical: cat ? `/shop?category=${cat.slug}` : g("tag") ? `/shop?tag=${encodeURIComponent(g("tag")!)}` : "/shop" } };
}

export default async function Shop({ searchParams }: { searchParams: SP }) {
  const { g, cats, cat, title } = await read(searchParams);
  const page = Math.max(1, Math.min(500, Number(g("page")) || 1));
  const [{ items, total }, colours] = await Promise.all([
    listProducts({ category: g("category"), gender: g("gender"), tag: g("tag"), q: g("q"), size: g("size"), colour: g("colour"), sale: g("sale") === "1", stock: g("stock") === "1", sort: g("sort"), page }), getColourNames()]);
  const pages = Math.ceil(total / PAGE_SIZE);
  const soon = cat && cat.count === 0;
  const href = (n: number) => { const u = new URLSearchParams(); for (const k of ["category", "gender", "tag", "q", "size", "colour", "sale", "stock", "sort"]) { const v = g(k); if (v) u.set(k, v); } if (n > 1) u.set("page", String(n)); return `/shop?${u}`; };
  return (
    <div className="wrap pb-24">
      <div className="pt-10 pb-8 lg:pt-16 lg:pb-12"><h1 className="display text-[clamp(2.75rem,9vw,8rem)] break-words">{title}</h1>{cat?.description && <p className="mt-4 max-w-md text-lg text-mute">{cat.description}</p>}</div>
      {soon ? (
        <div className="grid gap-12 border-t border-ink pt-10 lg:grid-cols-2 lg:gap-20">
          <div><p className="display mb-4 text-3xl">Not released yet</p><p className="mb-8 max-w-md">Leave your email and we will write once when the first {cat.name.toLowerCase()} go on sale.</p><Subscribe topic={cat.slug} cta="Notify me" done="Done. We will write when it lands." /></div>
          <Link href="/shop" className="btn self-start justify-self-start">Shop what is out now <span className="arrow" /></Link>
        </div>
      ) : (
        <>
          <Filters categories={cats.filter((c) => c.count).map((c) => [c.slug, c.name])} colours={colours} sizes={[...SIZES]} total={total} />
          {items.length ? <div className="grid grid-cols-2 gap-x-4 gap-y-10 pt-8 lg:grid-cols-4 lg:gap-x-5">{items.map((p, i) => <ProductCard key={`${p.id}-${g("colour") ?? ""}`} p={p} colour={g("colour")} priority={i < 4} />)}</div>
            : <div className="py-20"><p className="display mb-4 text-4xl">No matches</p><p className="mb-8">{g("q") ? "Check the spelling, or search for a colour or style." : "No style fits every filter you picked. Remove one to see more."}</p><Link href="/shop" className="btn">See everything <span className="arrow" /></Link></div>}
          {pages > 1 && <nav aria-label="Pages" className="mt-16 flex items-center justify-center gap-4">{page > 1 && <Link className="pill" href={href(page - 1)}>Previous</Link>}<span className="text-sm">Page {page} of {pages}</span>{page < pages && <Link className="pill" href={href(page + 1)}>Next</Link>}</nav>}
        </>
      )}
    </div>
  );
}
