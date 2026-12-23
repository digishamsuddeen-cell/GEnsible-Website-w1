import type { Metadata } from "next";
import { siteUrl } from "@/lib/site";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ProductCard } from "@/components/store/card";
import { ProductView } from "@/components/store/product";
import { getProduct, listProducts } from "@/lib/catalog";
import { getSettings } from "@/lib/settings";
type Props = { params: Promise<{ slug: string }>; searchParams: Promise<{ colour?: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = await getProduct((await params).slug);
  if (!p) return { title: "Not found" };
  return { title: p.name, description: p.description.slice(0, 155), alternates: { canonical: `/product/${p.slug}` }, openGraph: { title: p.name, description: p.description, images: p.images.slice(0, 2).map((i) => i.url) } };
}
export default async function Page({ params, searchParams }: Props) {
  const p = await getProduct((await params).slug);
  if (!p) notFound();
  const [s, same] = await Promise.all([getSettings(), listProducts({ category: p.categorySlug ?? undefined, not: p.id, limit: 4 })]);
  const related = same.items.length >= 2 ? same.items : (await listProducts({ not: p.id, limit: 4 })).items;
  const base = siteUrl(), abs = (u: string) => (u.startsWith("http") ? u : base + u);
  const ld = { "@context": "https://schema.org", "@type": "Product", name: p.name, description: p.description, image: p.images.map((i) => abs(i.url)), brand: { "@type": "Brand", name: "GENSIBLE" },
    offers: { "@type": "Offer", url: `${base}/product/${p.slug}`, priceCurrency: "INR", price: p.price, availability: `https://schema.org/${p.variants.some((v) => v.stock > 0) ? "InStock" : "OutOfStock"}` } };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, "\\u003c") }} />
      <nav aria-label="Breadcrumb" className="wrap pt-5 text-sm text-mute"><Link href="/shop" className="hover:underline">Shop</Link>{p.category && <> / <Link href={`/shop?category=${p.categorySlug}`} className="hover:underline">{p.category}</Link></>}</nav>
      <ProductView key={p.id} p={p} chart={s.sizeChart} initialColour={(await searchParams).colour} />
      {related.length > 0 && <section className="wrap pb-24"><h2 className="display mb-8 text-[clamp(2rem,5vw,4.5rem)]">Goes with</h2><div className="grid grid-cols-2 gap-x-4 gap-y-10 lg:grid-cols-4 lg:gap-x-5">{related.map((r) => <ProductCard key={r.id} p={r} />)}</div></section>}
    </>
  );
}
