import Image from "next/image";
import Link from "next/link";
import { Hero } from "@/components/store/hero";
import { Price, ProductCard } from "@/components/store/card";
import { getCategories, listProducts, type Card } from "@/lib/catalog";
import { getSettings } from "@/lib/settings";
import { socialLinks } from "@/lib/social";

const Title = ({ children, href, link }: { children: React.ReactNode; href: string; link: string }) => (
  <div className="reveal mb-8 flex flex-wrap items-end justify-between gap-x-8 gap-y-4 lg:mb-12">
    <h2 className="display text-[clamp(2.5rem,7.4vw,6.5rem)]">{children}</h2>
    <Link href={href} className="pill group mb-2">{link}<span className="arrow" /></Link>
  </div>
);

export default async function Home() {
  const [s, cats, collection, fresh, best] = await Promise.all([getSettings(), getCategories(), listProducts({ tag: "featured", limit: 8 }), listProducts({ tag: "new", limit: 8 }), listProducts({ tag: "popular", limit: 5 })]);
  const soon = (href: string) => { const slug = new URL(href, "http://x").searchParams.get("category"); return Boolean(slug && cats.find((c) => c.slug === slug)?.count === 0); };
  const looks = fresh.items.flatMap((p): { p: Card; c?: string }[] => (p.colors.length ? p.colors.map((c) => ({ p, c: c.name })) : [{ p }])).slice(0, 10);
  const strip = `${s.brand.marquee} — `.repeat(3);
  return (
    <>
      <Hero hero={s.hero} />
      <ul aria-label="Social media" className="label wrap flex flex-wrap justify-center gap-x-10 gap-y-3 pt-2 pb-12 text-[clamp(.9375rem,1.5vw,1.25rem)]!">
        {socialLinks(s).map((x) => <li key={x.name}>{x.href ? <a href={x.href} target="_blank" rel="noopener" className="underline-offset-8 hover:underline">{x.name}</a> : <span className="text-mute">{x.name} <sup className="text-[.6em] font-medium">Soon</sup></span>}</li>)}
      </ul>
      <div className="group overflow-hidden border-y border-line py-4">
        <p className="sr-only">{s.brand.marquee}</p>
        <div aria-hidden className="label flex w-max animate-marquee text-[clamp(.9375rem,1.5vw,1.25rem)]! font-medium! whitespace-pre text-mute group-hover:[animation-play-state:paused]"><span>{strip}</span><span>{strip}</span></div>
      </div>

      {s.collections.cards.length > 0 && (
        <section aria-label="Featured collections" className="wrap grid gap-4 py-16 lg:grid-cols-[1.75fr_1.4fr_1fr] lg:gap-5 lg:py-24">
          {s.collections.cards.map((c) => (
            <Link key={c.title} href={c.href} className="reveal group relative block aspect-4/5 overflow-hidden bg-plate text-paper sm:aspect-5/4 lg:aspect-auto lg:h-[38rem]">
              {c.image && <Image src={c.image} alt="" fill sizes="(min-width:1024px) 42vw, 100vw" className="object-cover object-top transition-transform duration-[1200ms] ease-(--ease-out) group-hover:scale-[1.04]" />}
              <span className="absolute inset-0 bg-linear-to-t from-black/85 via-black/25 to-transparent" />
              <span className="absolute inset-x-5 bottom-7 flex flex-col items-center gap-5 text-center">
                <span className="display text-[clamp(1.75rem,2.6vw,2.5rem)]">{c.title}</span>
                {(c.note || soon(c.href)) && <span className="text-sm">{c.note || "In development. Get notified."}</span>}
                <span className="label rounded-full border border-paper px-6 py-3 transition-colors group-hover:bg-paper group-hover:text-ink">Explore</span>
              </span>
            </Link>
          ))}
        </section>
      )}

      {s.rail.on && s.rail.image && (
        <section aria-labelledby="rail-title" className="relative mb-20 bg-[#e2d8d0] lg:mb-28 lg:aspect-[2/1] lg:min-h-[40rem] lg:w-full">
          <div className="relative aspect-[1122/1240] [mask-image:linear-gradient(#000_88%,transparent)] lg:hidden"><Image src={s.rail.image} alt="" fill quality={88} sizes="(min-width:1024px) 1px, 100vw" className="object-cover" /></div>
          <Image src={s.rail.wideImage || s.rail.image} alt="" fill quality={88} sizes="(min-width:1024px) max(100vw, 80rem), 1px" className="object-cover object-right max-lg:hidden" />
          {/* The rail sits 13% down the wide photo, so the string starts there and the tag hangs below it. */}
          <div className="relative mx-4 -mt-[9vw] pb-12 sm:mx-auto sm:max-w-lg lg:absolute lg:top-[12.4%] lg:left-[max(4vw,calc((100%-88rem)/2+3.5rem))] lg:mx-0 lg:mt-0 lg:w-72 xl:w-[clamp(27rem,30vw,29rem)] lg:max-w-none lg:pb-0">
            <svg aria-hidden viewBox="0 0 20 100" preserveAspectRatio="none" className="mx-auto -mb-6 hidden h-[clamp(4.5rem,7vw,7.5rem)] w-5 lg:relative lg:z-10 lg:block" fill="none" stroke="#1c1917" strokeWidth="1.5"><path vectorEffect="non-scaling-stroke" d="M10 97 C4 70 3 30 6 6 Q10 -2 14 6 C17 30 16 70 10 97" /></svg>
            <div className="bg-paper px-5 pt-4 pb-5 shadow-[-12px_18px_32px_rgb(70_48_32/0.2)] sm:px-7 sm:pb-7 lg:max-xl:px-5 lg:max-xl:pb-5">
              <span aria-hidden className="mx-auto block size-4 rounded-full border-[3px] border-[#a8a096] bg-[#e2d8d0]" />
              <h2 id="rail-title" className="display mt-5 text-[clamp(2.125rem,3.3vw,3.25rem)]">{s.rail.heading}</h2>
              {s.rail.text && <p className="mt-3 text-mute lg:max-[87.5rem]:hidden">{s.rail.text}</p>}
              <ul className="mt-5 border-t border-ink">
                {s.rail.items.map((x) => (
                  <li key={x.name} className="border-b border-line">
                    <Link href={x.href || "/shop"} className="group grid grid-cols-[6.75rem_1fr] items-baseline gap-3 py-3 lg:max-xl:grid-cols-[5.75rem_1fr]"><span className="label text-[.8125rem]!">{x.name}</span><span className="text-[.9375rem] leading-snug underline-offset-4 group-hover:underline">{x.note}</span></Link>
                  </li>
                ))}
              </ul>
              <Link href={s.rail.href || "/shop"} className="btn mt-5 w-full">{s.rail.ctaLabel} <span className="arrow" /></Link>
            </div>
          </div>
        </section>
      )}

      {collection.items.length > 0 && (
        <section className="wrap pb-20 lg:pb-28">
          <Title href="/shop" link="Shop all">Our collection</Title>
          <div className="grid grid-cols-2 gap-x-4 gap-y-10 lg:grid-cols-4 lg:gap-x-5">{collection.items.map((p) => <div key={p.id} className="reveal"><ProductCard p={p} /></div>)}</div>
        </section>
      )}

      {s.banner.on && s.banner.wide && s.banner.image && (
        <section className="relative overflow-hidden bg-bone">
          {/* From lg up the lettering is part of the photo, so the same words are kept for screen readers only. */}
          <div className="wrap pt-14 pb-9 lg:absolute lg:inset-x-0 lg:top-[83.5%] lg:z-10 lg:mx-0 lg:max-w-none lg:p-0 lg:pl-[4%]">
            <div className="lg:sr-only">
              <h2 className="display text-[clamp(2.5rem,11.5vw,6rem)]">{s.banner.heading}</h2>
              {s.banner.eyebrow && <p className="mt-3 text-xl italic">{s.banner.eyebrow}</p>}
              {s.banner.text && <p className="display mt-6 text-[clamp(1.375rem,6vw,3rem)] text-[#6a0a12]">{s.banner.text}</p>}
            </div>
            <Link href={s.banner.href || "/shop"} className="btn mt-7 lg:mt-0 lg:min-h-11!">{s.banner.ctaLabel} <span className="arrow" /></Link>
          </div>
          <div className="relative aspect-[1103/793] lg:aspect-[1983/793]"><Image src={s.banner.image} alt="" fill quality={88} sizes="(min-width:1024px) 100vw, 180vw" className="object-cover object-right" /></div>
        </section>
      )}

      {s.banner.on && !(s.banner.wide && s.banner.image) && (
        <section className="relative overflow-hidden bg-ink text-paper">
          <div className="wrap grid items-center gap-8 lg:grid-cols-[1.15fr_1fr]">
            <div className="relative z-10 order-2 pb-16 lg:order-none lg:py-28">
              {s.banner.eyebrow && <p className="label mb-5 text-sm!">{s.banner.eyebrow}</p>}
              <h2 className="display text-[clamp(3rem,7vw,6.25rem)]">{s.banner.heading}</h2>
              <p className="mt-6 max-w-md text-lg opacity-80">{s.banner.text}</p>
              <Link href={s.banner.href || "/shop?tag=limited"} className="btn mt-9 border-paper! bg-paper! text-ink! hover:bg-ink! hover:text-paper!">{s.banner.ctaLabel} <span className="arrow" /></Link>
            </div>
            {s.banner.image && <div className="relative aspect-4/5 max-lg:-mx-[clamp(1rem,4vw,3.5rem)] lg:h-[46rem] lg:w-full"><Image src={s.banner.image} alt="" fill sizes="(min-width:1024px) 46vw, 100vw" className="object-cover object-top" /></div>}
          </div>
        </section>
      )}

      {looks.length > 0 && (
        <section className="py-20 lg:py-28">
          <div className="wrap"><Title href="/shop?tag=new" link="See all">New arrivals</Title></div>
          <div tabIndex={0} role="region" aria-label="New arrivals, scroll sideways" className="no-bar flex snap-x gap-4 overflow-x-auto rail pb-2 lg:gap-5">
            {looks.map(({ p, c }) => <div key={`${p.id}${c}`} className="w-[68vw] shrink-0 snap-start sm:w-[38vw] lg:w-[23vw]"><ProductCard p={p} colour={c} sizes="(min-width:1024px) 23vw, 68vw" /></div>)}
          </div>
        </section>
      )}

      {s.offer.on && s.offer.image && (
        <section className="mb-20 bg-[#050b13] text-[#fbefe3] lg:mb-28 lg:grid lg:grid-cols-2 lg:items-center">
          {/* Phones show the whole poster. From lg up its lettering is cropped away and set as live text instead. */}
          <div className="relative aspect-4/5 overflow-hidden lg:order-2 lg:aspect-[1122/1120]"><Image src={s.offer.image} alt="" fill quality={88} sizes="(min-width:1024px) 50vw, 100vw" className="object-cover object-bottom" /></div>
          <div className="wrap pt-6 pb-12 lg:mr-0 lg:max-w-[44rem] lg:py-16">
            <div className="max-lg:sr-only">
              <h2 className="display text-[clamp(3rem,7vw,6.25rem)]">{s.offer.heading}</h2>
              {s.offer.text && <p className="mt-6 max-w-md text-2xl">{s.offer.text}</p>}
            </div>
            {s.offer.description && <p className="max-w-md text-lg opacity-85 max-lg:mb-7 lg:mt-4">{s.offer.description}</p>}
            <Link href={s.offer.href || "/shop"} className="btn border-[#fbefe3]! bg-[#fbefe3]! text-ink! hover:bg-transparent! hover:text-[#fbefe3]! max-lg:w-full lg:mt-9">{s.offer.ctaLabel} <span className="arrow" /></Link>
          </div>
        </section>
      )}

      {best.items.length > 0 && (
        <section className="wrap pb-20 lg:pb-28">
          <Title href="/shop?tag=popular" link="See all">Best sellers</Title>
          <ol className="border-t border-ink">
            {best.items.map((p) => (
              <li key={p.id} className="reveal border-b border-line">
                <Link href={`/product/${p.slug}`} className="group grid grid-cols-[5rem_1fr_auto] items-center gap-4 py-4 sm:grid-cols-[7rem_1fr_auto_auto] sm:gap-8">
                  <span className="relative block aspect-4/5 overflow-hidden bg-plate">{p.image && <Image src={p.image} alt="" fill sizes="112px" className="object-cover transition-transform duration-700 group-hover:scale-110" />}</span>
                  <span className="display text-[clamp(1.125rem,3vw,2.5rem)] transition-transform duration-500 ease-(--ease-out) group-hover:translate-x-3">{p.name}</span>
                  <span className="text-sm text-mute max-sm:hidden">{p.colors.map((c) => c.name).join(", ")}</span>
                  <Price price={p.price} regular={p.regular} className="text-right tabular-nums" />
                </Link>
              </li>
            ))}
          </ol>
        </section>
      )}

      <section className="bg-bone">
        <div className="wrap grid items-center gap-10 py-16 lg:grid-cols-[1fr_1.2fr] lg:gap-20 lg:py-24">
          {s.story.image && <div className="reveal relative aspect-7/10 max-h-[54rem] overflow-hidden"><Image src={s.story.image} alt="GENSIBLE pieces from the collection" fill sizes="(min-width:1024px) 42vw, 100vw" className="object-cover" /></div>}
          <div><h2 className="display reveal text-[clamp(2.5rem,6vw,5.25rem)]">{s.story.heading}</h2>
            {s.story.body.split(/\n\n+/).map((t) => <p key={t} className="reveal mt-5 max-w-lg text-lg">{t}</p>)}
            <Link href="/about" className="btn btn-line mt-9 bg-transparent!">Our story <span className="arrow" /></Link></div>
        </div>
      </section>
    </>
  );
}
