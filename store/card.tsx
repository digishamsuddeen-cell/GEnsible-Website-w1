"use client";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import type { Card } from "@/lib/catalog";
import { money } from "@/lib/format";
import { HeartIcon } from "../icons";
import { useStore } from "./provider";

export function Price({ price, regular, className = "" }: { price: number; regular: number; className?: string }) {
  return price < regular ? (
    <span className={className}><span className="sr-only">Sale price </span>{money(price)} <s className="ml-1.5 font-normal text-mute"><span className="sr-only">Regular price </span>{money(regular)}</s></span>
  ) : <span className={className}>{money(price)}</span>;
}

export function WishButton({ id, name, className = "" }: { id: number; name: string; className?: string }) {
  const { wishlist, toggleWish } = useStore();
  const on = wishlist.includes(id);
  return <button type="button" aria-pressed={on} aria-label={`${on ? "Remove" : "Save"} ${name} ${on ? "from" : "to"} wishlist`} onClick={() => toggleWish(id)} className={`grid size-11 place-items-center ${className}`}><HeartIcon filled={on} /></button>;
}

export function ProductCard({ p, colour, sizes = "(min-width:1024px) 25vw, 50vw", priority }: { p: Card; colour?: string; sizes?: string; priority?: boolean }) {
  const [pick, setPick] = useState(() => Math.max(0, p.colors.findIndex((c) => c.name.toLowerCase() === colour?.toLowerCase())));
  const c = p.colors[pick];
  const front = c?.image ?? p.image, back = c?.hover ?? p.hover;
  const href = `/product/${p.slug}${c && (pick > 0 || colour) ? `?colour=${encodeURIComponent(c.name.toLowerCase())}` : ""}`;
  const tag = p.stock === 0 ? "Sold out" : p.isLimited ? "Limited" : p.isNew ? "New" : null;
  return (
    <article className="group relative">
      <Link href={href} className="relative block aspect-4/5 overflow-hidden bg-plate">
        {front && <Image src={front} alt={p.alt} fill sizes={sizes} priority={priority} className="object-cover transition-transform duration-[900ms] ease-(--ease-out) group-hover:scale-[1.05]" />}
        {back && <Image src={back} alt="" fill sizes={sizes} className="object-cover opacity-0 transition-[opacity,transform] duration-500 group-hover:scale-[1.05] group-hover:opacity-100 max-lg:hidden" />}
        {tag && <span className="label absolute top-3 left-3 bg-paper px-2.5 py-1.5 text-[.6875rem]!">{tag}</span>}
      </Link>
      <WishButton id={p.id} name={p.name} className="absolute top-0.5 right-0.5" />
      <div className="flex items-start justify-between gap-3 pt-3.5">
        <h3 className="text-[.9375rem] leading-snug font-medium"><Link href={href} className="hover:underline">{p.name}</Link></h3>
        {p.colors.length > 1 && (
          <div className="flex shrink-0 pt-0.5" role="group" aria-label="Preview colours">
            {p.colors.map((k, i) => (
              <button key={k.id} type="button" aria-label={k.name} aria-pressed={i === pick} onClick={() => setPick(i)} onMouseEnter={() => setPick(i)} className="grid size-6 place-items-center">
                <span className={`size-4 rounded-full border border-black/15 ${i === pick ? "outline outline-offset-2 outline-ink" : ""}`} style={{ background: k.hex }} />
              </button>
            ))}
          </div>
        )}
      </div>
      <Price price={p.price} regular={p.regular} className="text-sm tabular-nums" />
    </article>
  );
}
