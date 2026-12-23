import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getSettings } from "@/lib/settings";
const P = { privacy: "Privacy policy", terms: "Terms and conditions", shipping: "Shipping policy", returns: "Return policy" } as const;
type Props = { params: Promise<{ slug: string }> };
const find = async (p: Props["params"]) => { const { slug } = await p; return Object.hasOwn(P, slug) ? (slug as keyof typeof P) : null; };
export async function generateMetadata({ params }: Props): Promise<Metadata> { const k = await find(params); return k ? { title: P[k], alternates: { canonical: `/policies/${k}` } } : { title: "Not found" }; }
export default async function Page({ params }: Props) {
  const k = await find(params);
  if (!k) notFound();
  const text = (await getSettings()).policies[k];
  return (
    <div className="wrap pt-10 pb-24 lg:pt-16"><h1 className="display mb-10 text-[clamp(2.25rem,6.5vw,6rem)]">{P[k]}</h1>
      <div className="grid gap-12 lg:grid-cols-[16rem_1fr]">
        <nav aria-label="Policies" className="order-2 lg:order-none"><ul className="border-t border-line">{Object.entries(P).map(([s, n]) => <li key={s} className="border-b border-line"><Link href={`/policies/${s}`} aria-current={s === k ? "page" : undefined} className="block py-3 text-mute hover:text-ink aria-[current]:font-medium aria-[current]:text-ink">{n}</Link></li>)}</ul></nav>
        <article className="prose-lite [&>h2:first-child]:mt-0">{text.split(/\n{2,}|\n(?=## )|(?<=^## .*)\n/m).map((b, i) => b.startsWith("## ") ? <h2 key={i}>{b.slice(3)}</h2> : b.trim() && <p key={i}>{b}</p>)}</article>
      </div></div>
  );
}
