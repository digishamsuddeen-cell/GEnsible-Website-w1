import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { listProducts } from "@/lib/catalog";
import { getSettings } from "@/lib/settings";
export const metadata: Metadata = { title: "Our story", description: "How GENSIBLE turns things we grew up around into oversized streetwear." };
export default async function Page() {
  const [s, { items }] = await Promise.all([getSettings(), listProducts({ limit: 6 })]);
  return (
    <div className="pb-24">
      <div className="wrap pt-10 lg:pt-16"><h1 className="display text-[clamp(2.75rem,10vw,9rem)]">{s.story.heading}</h1></div>
      <div className="wrap grid gap-10 pt-10 lg:grid-cols-[1.2fr_1fr] lg:gap-20 lg:pt-16">
        {s.story.image && <div className="relative aspect-7/10 bg-plate"><Image src={s.story.image} alt="GENSIBLE pieces from the collection" fill priority sizes="(min-width:1024px) 50vw, 100vw" className="object-cover" /></div>}
        <div className="lg:sticky lg:top-44 lg:self-start">{s.story.body.split(/\n\n+/).map((t) => <p key={t} className="mb-5 max-w-prose text-xl leading-relaxed">{t}</p>)}<Link href="/shop" className="btn mt-4">Shop the collection <span className="arrow" /></Link></div>
      </div>
      {items.length > 0 && <div className="wrap mt-20"><ul className="border-t border-ink">{items.map((p) => <li key={p.id} className="border-b border-line"><Link href={`/product/${p.slug}`} className="group flex items-baseline justify-between gap-6 py-5"><span className="display text-[clamp(1.25rem,3.5vw,3rem)] transition-transform duration-500 group-hover:translate-x-3">{p.name}</span><span className="arrow shrink-0 self-center" /></Link></li>)}</ul></div>}
    </div>
  );
}
