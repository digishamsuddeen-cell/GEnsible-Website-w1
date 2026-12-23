"use client";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState, useTransition } from "react";
import { Dialog } from "./dialog";
import { CloseIcon } from "../icons";

type Opt = [value: string, label: string];
export function Filters({ categories, colours, sizes, total }: { categories: Opt[]; colours: { name: string; hex: string }[]; sizes: string[]; total: number }) {
  const router = useRouter(), path = usePathname(), sp = useSearchParams(), [pending, go] = useTransition(), [open, setOpen] = useState(false);
  const set = (k: string, v: string | null) => {
    const n = new URLSearchParams(sp); n.delete("page");
    if (v === null || sp.get(k) === v) n.delete(k); else n.set(k, v);
    go(() => router.push(`${path}${n.size ? `?${n}` : ""}`, { scroll: false }));
  };
  const chip = (k: string, v: string, label: React.ReactNode, compact = false) => <button key={v} className={`pill ${compact ? "min-w-11 px-3!" : ""}`} aria-pressed={sp.get(k) === v} aria-current={sp.get(k) === v ? "true" : undefined} onClick={() => set(k, v)}>{label}</button>;
  const active = ["category", "gender", "tag", "size", "colour", "sale", "stock"].filter((k) => sp.get(k));
  const group = (title: string, body: React.ReactNode) => <fieldset className="border-t border-line py-5"><legend className="label float-left mb-3 w-full">{title}</legend><div className="clear-both flex flex-wrap gap-2">{body}</div></fieldset>;
  return (
    <div className={`flex items-center justify-between gap-3 border-y border-line py-3 transition-opacity ${pending ? "opacity-50" : ""}`} aria-busy={pending}>
      <button className="pill" aria-haspopup="dialog" onClick={() => setOpen(true)}>Filter{active.length > 0 && <span className="grid size-5 place-items-center rounded-full bg-ink text-[.625rem] text-paper">{active.length}</span>}</button>
      <p className="text-sm text-mute" role="status">{total} {total === 1 ? "style" : "styles"}</p>
      <label className="pill pr-2!"><span className="sr-only">Sort by</span>
        <select className="label bg-transparent focus:outline-none [&>option]:bg-paper [&>option]:text-ink" value={sp.get("sort") ?? "new"} onChange={(e) => set("sort", e.target.value === "new" ? null : e.target.value)}>
          <option value="new">Newest</option><option value="popular">Most popular</option><option value="price-asc">Price, low to high</option><option value="price-desc">Price, high to low</option><option value="name">Name, A to Z</option>
        </select></label>
      <Dialog open={open} onClose={() => setOpen(false)} label="Filter products" className="my-0 mr-auto ml-0 h-dvh max-h-none w-full max-w-sm animate-[fade_.25s] bg-paper">
        <div className="flex min-h-full flex-col px-6">
          <div className="flex items-center justify-between py-4"><h2 className="display text-2xl">Filter</h2><button className="pill w-11 px-0!" aria-label="Close filters" onClick={() => setOpen(false)}><CloseIcon size={18} /></button></div>
          {group("Category", categories.map(([v, l]) => chip("category", v, l)))}
          {group("For", [["men", "Men"], ["women", "Women"], ["unisex", "Unisex"]].map(([v, l]) => chip("gender", v, l)))}
          {group("Edit", <>{[["new", "New arrivals"], ["popular", "Popular"], ["limited", "Limited"]].map(([v, l]) => chip("tag", v, l))}{chip("sale", "1", "On sale")}{chip("stock", "1", "In stock")}</>)}
          {group("Size in stock", sizes.map((s) => chip("size", s, s, true)))}
          {group("Colour", colours.map((c) => chip("colour", c.name.toLowerCase(), <><span className="size-3.5 rounded-full border border-black/20" style={{ background: c.hex }} />{c.name}</>)))}
          <div className="sticky bottom-0 mt-auto flex gap-2 bg-paper py-5">
            {active.length > 0 && <button className="btn btn-line flex-1 px-4!" onClick={() => go(() => router.push(path, { scroll: false }))}>Clear</button>}
            <button className="btn flex-1 px-4!" onClick={() => setOpen(false)}>Show {total}</button>
          </div>
        </div>
      </Dialog>
    </div>
  );
}
