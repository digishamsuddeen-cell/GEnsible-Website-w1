import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { Analytics } from "@/components/store/analytics";
import { BagDrawer } from "@/components/store/bag";
import { Header } from "@/components/store/header";
import { StoreProvider } from "@/components/store/provider";
import { Subscribe } from "@/components/store/subscribe";
import { WhatsAppIcon } from "@/components/icons";
import { Wordmark } from "@/components/wordmark";
import { getCategories, listProducts } from "@/lib/catalog";
import { waLink } from "@/lib/format";
import { getSettings } from "@/lib/settings";
import { socialLinks } from "@/lib/social";

export default async function StoreLayout({ children }: { children: React.ReactNode }) {
  await connection();
  const [s, categories, arrivals] = await Promise.all([getSettings(), getCategories(), listProducts({ tag: "new", limit: 3 })]);
  const social = socialLinks(s).filter((x) => x.href);
  const col = (title: string, links: [string, string][]) => (
    <nav aria-label={title}><h2 className="label mb-4">{title}</h2><ul className="space-y-2.5 text-[.9375rem]">{links.map(([n, h]) => <li key={n}>{h.startsWith("http") ? <a href={h} target="_blank" rel="noopener" className="hover:underline">{n}</a> : <Link href={h} className="hover:underline">{n}</Link>}</li>)}</ul></nav>
  );
  return (
    <StoreProvider>
      <a href="#main" className="btn sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50">Skip to content</a>
      {s.brand.announcementOn && s.brand.announcement && <p className="label no-print bg-ink px-4 py-2.5 text-center text-paper">{s.brand.announcement}</p>}
      <Suspense fallback={<div className="h-18 border-b border-line lg:h-32" />}>
        <Header logo={s.brand.logoUrl} categories={categories.map(({ slug, name, count }) => ({ slug, name, count }))} arrivals={arrivals.items.map(({ slug, name, image }) => ({ slug, name, image }))} social={social} />
      </Suspense>
      <main id="main" className="min-h-[70vh]">{children}</main>
      <footer className="no-print bg-ink text-paper">
        <div className="wrap pt-16 pb-8 lg:pt-24">
          <div className="grid gap-x-10 gap-y-14 lg:grid-cols-[1.4fr_1fr]">
            <div id="newsletter" className="max-w-xl scroll-mt-40"><h2 className="display mb-3 text-[clamp(2rem,4vw,3.25rem)]">Hear about drops first</h2><p className="mb-6 opacity-75">New pieces and limited runs, by email. Leave whenever you like.</p><Subscribe /></div>
            <div className="grid grid-cols-2 gap-8 sm:grid-cols-3 lg:grid-cols-2">
              {col("Shop", [["New arrivals", "/shop?tag=new"], ["Popular", "/shop?tag=popular"], ["Limited drops", "/shop?tag=limited"], ...categories.map((c) => [c.name, `/shop?category=${c.slug}`] as [string, string])])}
              {col("Help", [["Track order", "/account"], ["Contact", "/contact"], ["Shipping policy", "/policies/shipping"], ["Return policy", "/policies/returns"], ["Privacy policy", "/policies/privacy"], ["Terms and conditions", "/policies/terms"]])}
              {social.length > 0 && col("Follow", social.map((x) => [x.name, x.href]))}
            </div>
          </div>
          <Wordmark className="mt-16 h-auto w-full lg:mt-24" />
          <div className="mt-6 flex flex-wrap justify-between gap-x-8 gap-y-1 text-sm opacity-75"><p>© {new Date().getFullYear()} {s.contact.legalName || "GENSIBLE"}{s.contact.gstin && `. GSTIN ${s.contact.gstin}`}</p><p>Est. 2027</p></div>
        </div>
      </footer>
      <BagDrawer />
      {s.social.whatsapp && <a href={waLink(s.social.whatsapp, "Hi GENSIBLE, I have a question.")} target="_blank" rel="noopener" aria-label="Chat with us on WhatsApp" className="no-print fixed right-4 bottom-4 z-20 grid size-13 place-items-center rounded-full border border-paper bg-ink text-paper transition-colors hover:bg-paper hover:text-ink"><WhatsAppIcon /></a>}
      <Analytics gaId={s.analytics.gaId} pixelId={s.analytics.metaPixelId} />
    </StoreProvider>
  );
}
