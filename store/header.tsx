"use client";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import type { Card } from "@/lib/catalog";
import { money } from "@/lib/format";
import { BagIcon, ChevronIcon, CloseIcon, MenuIcon, SearchIcon, UserIcon } from "../icons";
import { Symbol, Wordmark } from "../wordmark";
import { Dialog } from "./dialog";
import { api, useStore } from "./provider";

type Cat = { slug: string; name: string; count: number };
type Props = { logo: string; categories: Cat[]; arrivals: { slug: string; name: string; image: string | null }[]; social: { name: string; href: string }[] };

function Dropdown({ label, children }: { label: string; children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null), id = useId(), path = usePathname(), params = useSearchParams();
  useEffect(() => setOpen(false), [path, params]);
  useEffect(() => {
    if (!open) return;
    const away = (e: Event) => !box.current?.contains(e.target as Node) && setOpen(false);
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") { setOpen(false); box.current?.querySelector("button")?.focus(); } };
    document.addEventListener("pointerdown", away); document.addEventListener("focusin", away); document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("pointerdown", away); document.removeEventListener("focusin", away); document.removeEventListener("keydown", esc); };
  }, [open]);
  return (
    <div ref={box} className="relative">
      <button className="pill w-44 justify-between!" aria-expanded={open} aria-controls={id} onClick={() => setOpen((o) => !o)}>
        {label}<span className={`transition-transform duration-300 ${open ? "rotate-180" : ""}`}><ChevronIcon size={16} /></span>
      </button>
      {open && <div id={id} className="absolute top-full left-0 z-40 mt-2 min-w-72 animate-[drop_.25s_var(--ease-out)] border border-ink bg-paper">{children}</div>}
    </div>
  );
}

function Search({ onGo, autoFocus, className = "" }: { onGo?: () => void; autoFocus?: boolean; className?: string }) {
  const [term, setTerm] = useState(""), [res, setRes] = useState<{ items: Card[]; total: number } | null>(null), [open, setOpen] = useState(false);
  const router = useRouter(), box = useRef<HTMLFormElement>(null), path = usePathname();
  useEffect(() => { setOpen(false); }, [path]);
  useEffect(() => {
    const t = term.trim();
    if (t.length < 2) { setRes(null); return; }
    const ctl = new AbortController();
    const timer = setTimeout(() => api<{ items: Card[]; total: number }>("/api/search", { q: t }, ctl.signal).then((r) => r.ok && setRes(r)).catch(() => {}), 200);
    return () => { clearTimeout(timer); ctl.abort(); };
  }, [term]);
  useEffect(() => {
    const away = (e: Event) => !box.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener("pointerdown", away);
    return () => document.removeEventListener("pointerdown", away);
  }, []);
  const go = () => { setOpen(false); onGo?.(); };
  return (
    <form ref={box} role="search" className={`relative ${className}`} onKeyDown={(e) => e.key === "Escape" && setOpen(false)}
      onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && e.relatedTarget && setOpen(false)}
      onSubmit={(e) => { e.preventDefault(); if (term.trim()) { router.push(`/shop?q=${encodeURIComponent(term.trim())}`); go(); } }}>
      <label className="flex h-10 items-center rounded-full border border-line bg-paper pr-1 pl-4 focus-within:border-ink">
        <span className="sr-only">Search products</span>
        <input type="search" value={term} autoFocus={autoFocus} placeholder="SEARCH" onFocus={() => setOpen(true)} onChange={(e) => { setTerm(e.target.value); setOpen(true); }}
          className="label min-w-0 flex-1 bg-transparent placeholder:text-ink focus:outline-none max-sm:text-base" />
        <button aria-label="Search" className="grid size-8 place-items-center rounded-full hover:bg-ink hover:text-paper"><SearchIcon size={17} /></button>
      </label>
      {open && res && (
        <div className="absolute top-full left-0 z-40 mt-2 w-full min-w-72 animate-[drop_.25s_var(--ease-out)] border border-ink bg-paper">
          {res.items.length === 0 ? <p className="p-4 text-sm">Nothing matches “{term.trim()}”. Try a colour or a style, such as “navy” or “raglan”.</p> : (
            <ul>
              {res.items.map((p) => (
                <li key={p.id} className="border-b border-line last:border-0">
                  <Link href={`/product/${p.slug}`} onClick={go} className="flex items-center gap-3 p-2 hover:bg-bone">
                    <span className="relative block h-16 w-13 shrink-0 bg-plate">{p.image && <Image src={p.image} alt="" fill sizes="52px" className="object-cover" />}</span>
                    <span className="min-w-0 text-sm"><span className="block truncate font-medium">{p.name}</span><span className="text-mute">{money(p.price)}</span></span>
                  </Link>
                </li>
              ))}
              {res.total > res.items.length && <li><button className="label w-full p-3 text-left hover:bg-bone">See all {res.total} results</button></li>}
            </ul>
          )}
        </div>
      )}
      <span className="sr-only" role="status">{open && res ? `${res.total} results` : ""}</span>
    </form>
  );
}

const FILTERS = [["Men", "gender=men"], ["Women", "gender=women"], ["Unisex", "gender=unisex"], ["Popular", "tag=popular"]] as const;

export function Header({ logo, categories, arrivals, social }: Props) {
  const { count, setOpen, ready } = useStore();
  const [menu, setMenu] = useState(false);
  const path = usePathname(), params = useSearchParams(), qs = params.toString();
  useEffect(() => setMenu(false), [path, qs]);
  const bagLabel = ready && count ? `Shopping bag, ${count} item${count === 1 ? "" : "s"}` : "Shopping bag, empty";
  const mark = logo ? <Image src={logo} alt="GENSIBLE" width={220} height={44} className="h-7 w-auto object-contain" unoptimized /> : <span className="flex items-center gap-2.5"><Symbol className="h-5 w-auto sm:h-6" title="" /><Wordmark className="h-3 w-auto sm:h-4" /></span>;
  const big = "display block py-1.5 text-[clamp(2rem,7vw,4.25rem)] transition-[padding] duration-300 hover:pl-4";
  return (
    <header className="no-print sticky top-0 z-30 border-b border-line bg-paper">
      <div className="wrap">
        <div className="grid h-18 grid-cols-[1fr_auto_1fr] items-center">
          <div><button className="pill w-14 px-0!" aria-label="Open menu" aria-haspopup="dialog" onClick={() => setMenu(true)}><MenuIcon size={18} /></button></div>
          <Link href="/" aria-label="GENSIBLE, home">{mark}</Link>
          <div className="flex justify-end">
            <Link href="/account" aria-label="Account and order tracking" className="pill w-11 px-0!"><UserIcon size={18} /></Link>
            <button className="pill relative -ml-px w-11 px-0!" aria-label={bagLabel} aria-haspopup="dialog" onClick={() => setOpen(true)}>
              <BagIcon size={18} />
              {ready && count > 0 && <span key={count} className="label absolute -top-1 -right-1 grid h-5 min-w-5 animate-[drop_.3s] place-items-center rounded-full bg-ink px-1 text-[.625rem]! text-paper">{count}</span>}
            </button>
          </div>
        </div>
        <div className="hidden items-center justify-between gap-6 pb-4 lg:flex">
          <div className="flex">
            <Dropdown label="Categories">
              <ul className="py-2">
                {categories.map((c) => <li key={c.slug}><Link href={`/shop?category=${c.slug}`} className="label flex justify-between gap-8 px-5 py-3 hover:bg-bone">{c.name}<span className="font-medium text-mute">{c.count || "Soon"}</span></Link></li>)}
                <li className="mt-2 border-t border-line pt-2"><Link href="/shop" className="label block px-5 py-3 hover:bg-bone">Everything</Link></li>
              </ul>
            </Dropdown>
            <div className="-ml-px"><Dropdown label="New arrivals">
              <ul>
                {arrivals.map((p) => (
                  <li key={p.slug} className="border-b border-line"><Link href={`/product/${p.slug}`} className="flex items-center gap-3 p-2 pr-5 hover:bg-bone">
                    <span className="relative block h-16 w-13 shrink-0 bg-plate">{p.image && <Image src={p.image} alt="" fill sizes="52px" className="object-cover" />}</span><span className="text-sm font-medium">{p.name}</span></Link></li>
                ))}
                <li><Link href="/shop?tag=new" className="label block px-5 py-4 hover:bg-bone">All new arrivals</Link></li>
              </ul>
            </Dropdown></div>
            <Search className="-ml-px w-60" />
          </div>
          <nav aria-label="Shop by" className="flex">
            {FILTERS.map(([name, f], i) => <Link key={f} href={`/shop?${f}`} aria-current={path === "/shop" && qs.includes(f) ? "true" : undefined} className={`pill px-5! ${i ? "-ml-px" : ""}`}>{name}</Link>)}
          </nav>
        </div>
      </div>
      <Dialog open={menu} onClose={() => setMenu(false)} label="Menu" className="m-0 h-dvh max-h-none w-full max-w-none animate-[fade_.3s] bg-paper">
        <div className="wrap flex min-h-full flex-col">
          <div className="grid h-18 shrink-0 grid-cols-[1fr_auto_1fr] items-center">
            <div><button className="pill w-14 px-0!" aria-label="Close menu" onClick={() => setMenu(false)}><CloseIcon size={18} /></button></div>{mark}<span />
          </div>
          <Search className="mt-2 lg:hidden" onGo={() => setMenu(false)} />
          <div className="grid flex-1 gap-10 py-8 lg:grid-cols-[2fr_1fr] lg:py-14">
            <nav aria-label="Main">
              {[["New arrivals", "/shop?tag=new"], ...categories.map((c) => [c.name, `/shop?category=${c.slug}`]), ["Limited drops", "/shop?tag=limited"], ["Our story", "/about"]].map(([n, h], i) => (
                <Link key={h} href={h} onClick={() => setMenu(false)} className={`${big} in-rise`} style={{ animationDelay: `${i * 45}ms` }}>{n}</Link>
              ))}
            </nav>
            <div className="flex flex-col justify-end gap-8">
              <div className="flex flex-wrap lg:hidden">{FILTERS.map(([n, f], i) => <Link key={f} href={`/shop?${f}`} onClick={() => setMenu(false)} className={`pill ${i ? "-ml-px" : ""}`}>{n}</Link>)}</div>
              <ul className="grid grid-cols-2 gap-x-6 gap-y-3 border-t border-line pt-6">
                {[["Track order", "/account"], ["Wishlist", "/wishlist"], ["Contact", "/contact"], ["Shipping", "/policies/shipping"], ["Returns", "/policies/returns"], ...social.map((s) => [s.name, s.href])].map(([n, h]) => (
                  <li key={n}>{h.startsWith("http") ? <a href={h} target="_blank" rel="noopener" className="hover:underline">{n}</a> : <Link href={h} onClick={() => setMenu(false)} className="hover:underline">{n}</Link>}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </Dialog>
    </header>
  );
}
