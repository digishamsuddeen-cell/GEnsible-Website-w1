import type { Metadata } from "next";
import Link from "next/link";
import { waLink } from "@/lib/format";
import { getSettings } from "@/lib/settings";
export const metadata: Metadata = { title: "Contact", description: "Reach GENSIBLE about an order, a return or a size question." };
export default async function Page() {
  const s = await getSettings(), c = s.contact;
  const rows: [string, React.ReactNode][] = [];
  if (s.social.whatsapp) rows.push(["WhatsApp", <a key="w" className="link" target="_blank" rel="noopener" href={waLink(s.social.whatsapp, "Hi GENSIBLE, I have a question.")}>Start a chat</a>]);
  if (c.email) rows.push(["Email", <a key="e" className="link break-all" href={`mailto:${c.email}`}>{c.email}</a>]);
  if (c.phone) rows.push(["Phone", <a key="p" className="link" href={`tel:${c.phone.replace(/[^\d+]/g, "")}`}>{c.phone}</a>]);
  if (c.hours) rows.push(["Hours", c.hours]);
  if (c.address) rows.push(["Address", <span key="a" className="whitespace-pre-line">{c.address}</span>]);
  return (
    <div className="wrap pt-10 pb-24 lg:pt-16"><h1 className="display mb-12 text-[clamp(2.75rem,9vw,8rem)]">Contact</h1>
      {rows.length ? <dl className="max-w-3xl border-t border-ink text-lg">{rows.map(([k, v]) => <div key={k} className="grid gap-1 border-b border-line py-5 sm:grid-cols-[12rem_1fr]"><dt className="label pt-1.5">{k}</dt><dd>{v}</dd></div>)}</dl> : <p className="max-w-md text-lg">Our contact details will be published here before launch.</p>}
      <p className="mt-10">Asking about a parcel? <Link href="/account" className="link">Track your order</Link> first. For exchanges, see the <Link href="/policies/returns" className="link">return policy</Link>.</p></div>
  );
}
