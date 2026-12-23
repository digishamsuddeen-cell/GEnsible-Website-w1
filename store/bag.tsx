"use client";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { money } from "@/lib/format";
import type { Line, Quote } from "@/lib/orders";
import { CloseIcon, MinusIcon, PlusIcon } from "../icons";
import { Dialog } from "./dialog";
import { useStore } from "./provider";

export function Qty({ value, onChange, max = 10, label }: { value: number; onChange: (n: number) => void; max?: number; label: string }) {
  const b = "grid size-11 place-items-center hover:bg-bone disabled:text-line";
  return (
    <div className="inline-flex items-center border border-line" role="group" aria-label={label}>
      <button type="button" className={b} aria-label="Decrease quantity" onClick={() => onChange(value - 1)} disabled={value <= 1}><MinusIcon size={14} /></button>
      <span className="label w-7 text-center text-sm!" aria-live="polite">{value}</span>
      <button type="button" className={b} aria-label="Increase quantity" onClick={() => onChange(value + 1)} disabled={value >= Math.min(10, max)}><PlusIcon size={14} /></button>
    </div>
  );
}

export function LineRow({ l, editable = true }: { l: Line; editable?: boolean }) {
  const { setQty } = useStore();
  return (
    <li className="flex gap-4 border-b border-line py-5">
      <Link href={`/product/${l.slug}?colour=${encodeURIComponent(l.color.toLowerCase())}`} className="relative block aspect-4/5 w-22 shrink-0 bg-plate">{l.image && <Image src={l.image} alt="" fill sizes="88px" className="object-cover" />}</Link>
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex justify-between gap-3">
          <Link href={`/product/${l.slug}`} className="font-medium hover:underline">{l.name}</Link>
          <span className="shrink-0 tabular-nums">{money(l.price * l.qty)}</span>
        </div>
        <p className="text-sm text-mute">{l.color}, {l.size}{!editable && `, qty ${l.qty}`}</p>
        {!l.available && <p className="mt-1 text-sm font-medium text-[#b3261e]">{l.stock ? `Only ${l.stock} left. Reduce the quantity to continue.` : "Sold out. Remove it to continue."}</p>}
        {editable && (
          <div className="mt-auto flex items-end justify-between pt-3">
            <Qty value={l.qty} max={l.stock} label={`Quantity of ${l.name}`} onChange={(n) => setQty(l.variantId, n)} />
            <button className="link py-2 text-sm" onClick={() => setQty(l.variantId, 0)} aria-label={`Remove ${l.name}, ${l.color}, ${l.size}`}>Remove</button>
          </div>
        )}
      </div>
    </li>
  );
}

export function CodeForm({ quote }: { quote: Quote | null }) {
  const { code, setCode, busy } = useStore();
  const [v, setV] = useState("");
  if (quote?.code) return <p className="flex items-center justify-between text-sm"><span>Code <strong className="label">{quote.code}</strong> applied</span><button type="button" className="link" onClick={() => setCode("")}>Remove</button></p>;
  return (
    <div>
      <div className="flex">
        <label className="flex-1"><span className="sr-only">Discount code</span>
          <input className="field uppercase placeholder:normal-case" placeholder="Discount code" value={v} maxLength={40} autoComplete="off" onChange={(e) => setV(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); setCode(v.trim()); } }} aria-invalid={Boolean(code && quote?.codeError)} /></label>
        <button type="button" className="btn btn-line -ml-px px-5!" disabled={!v.trim() || busy} onClick={() => setCode(v.trim())}>Apply</button>
      </div>
      <p role="status" className="text-sm text-[#b3261e]">{code && quote?.codeError ? <span className="mt-1.5 block">{quote.codeError}</span> : null}</p>
    </div>
  );
}

export function Totals({ q }: { q: Quote }) {
  const row = "flex justify-between gap-4";
  return (
    <dl className="space-y-1.5 text-sm tabular-nums">
      <div className={row}><dt>Subtotal</dt><dd>{money(q.subtotal)}</dd></div>
      {q.discount > 0 && <div className={row}><dt>Discount</dt><dd>−{money(q.discount)}</dd></div>}
      <div className={row}><dt>Shipping</dt><dd>{q.shipping ? money(q.shipping) : "Free"}</dd></div>
      <div className={`${row} border-t border-line pt-3 text-base`}><dt className="label text-sm!">Total</dt><dd className="label text-lg!">{money(q.total)}</dd></div>
    </dl>
  );
}

export function BagDrawer() {
  const { open, setOpen, items, quote, busy, error, notice, refresh, ready } = useStore();
  const away = quote && quote.freeAbove > 0 && quote.shipping > 0 ? quote.freeAbove - (quote.subtotal - quote.discount) : 0;
  return (
    <Dialog open={open} onClose={() => setOpen(false)} label="Shopping bag" className="my-0 mr-0 ml-auto h-dvh max-h-none w-full max-w-[29rem] animate-[drawer_.5s_var(--ease-out)] bg-paper">
      <div className="flex h-full flex-col">
        <div className="flex items-center justify-between border-b border-line px-6 py-4">
          <h2 className="display text-2xl">Your bag</h2>
          <button className="pill w-11 px-0!" aria-label="Close bag" onClick={() => setOpen(false)}><CloseIcon size={18} /></button>
        </div>
        {ready && !items.length ? (
          <div className="flex flex-1 flex-col items-start justify-center gap-6 px-6">
            <p className="display text-4xl">Nothing here yet</p>
            {notice && <p>{notice}</p>}
            <Link href="/shop" className="btn" onClick={() => setOpen(false)}>Shop the collection <span className="arrow" /></Link>
          </div>
        ) : error ? (
          <div className="flex-1 p-6"><p>{error}</p><button className="btn mt-5" onClick={refresh}>Try again</button></div>
        ) : (
          <>
            <ul className={`flex-1 overflow-y-auto px-6 transition-opacity ${busy ? "opacity-60" : ""}`} aria-busy={busy}>
              {notice && <li className="bg-bone p-3 text-sm">{notice}</li>}
              {quote ? quote.lines.map((l) => <LineRow key={l.variantId} l={l} />) : items.map((i) => <li key={i.variantId} className="my-5 h-28 animate-pulse bg-bone" />)}
            </ul>
            {quote && (
              <div className="space-y-4 border-t border-ink px-6 py-5">
                {away > 0 && <p className="text-sm">Spend {money(away)} more for free shipping.</p>}
                <CodeForm quote={quote} />
                <Totals q={quote} />
                {quote.payable && !busy ? <Link href="/checkout" className="btn w-full" onClick={() => setOpen(false)}>Checkout <span className="arrow" /></Link> : <button className="btn w-full" disabled>{busy ? "Updating" : "Fix the items above to check out"}</button>}
              </div>
            )}
          </>
        )}
      </div>
    </Dialog>
  );
}
