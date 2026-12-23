"use client";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import type { ProductDetail } from "@/lib/catalog";
import type { Settings } from "@/lib/settings-defaults";
import { track } from "@/lib/track";
import { CloseIcon, PlusIcon } from "../icons";
import { Qty } from "./bag";
import { Price, WishButton } from "./card";
import { Dialog } from "./dialog";
import { useStore } from "./provider";

type P = NonNullable<ProductDetail>;
type Img = P["images"][number];

function Zoom({ img, priority, onOpen }: { img: Img; priority?: boolean; onOpen: () => void }) {
  const ref = useRef<HTMLButtonElement>(null);
  return (
    <button ref={ref} type="button" onClick={onOpen} aria-label={`Enlarge image: ${img.alt}`} className="group relative block aspect-4/5 w-full cursor-zoom-in overflow-hidden bg-plate"
      onPointerMove={(e) => { if (e.pointerType !== "mouse") return; const r = ref.current!.getBoundingClientRect(); ref.current!.style.setProperty("--o", `${((e.clientX - r.left) / r.width) * 100}% ${((e.clientY - r.top) / r.height) * 100}%`); }}>
      <Image src={img.url} alt={img.alt} fill quality={88} priority={priority} sizes="(min-width:1024px) 32vw, 100vw" className="object-cover transition-transform duration-500 ease-(--ease-out) [transform-origin:var(--o,50%_50%)] [@media(hover:hover)]:group-hover:scale-[1.8]" />
    </button>
  );
}

function Lightbox({ images, at, setAt }: { images: Img[]; at: number | null; setAt: (n: number | null) => void }) {
  const [big, setBig] = useState(false), box = useRef<HTMLDivElement>(null);
  useEffect(() => setBig(false), [at]);
  const move = (d: number) => setAt(((at ?? 0) + d + images.length) % images.length);
  const img = at === null ? null : images[at];
  return (
    <Dialog open={at !== null} onClose={() => setAt(null)} label="Product image" className="m-0 h-dvh max-h-none w-full max-w-none animate-[fade_.25s] bg-paper">
      {img && (
        <div className="flex h-full flex-col" onKeyDown={(e) => { if (e.key === "ArrowRight") move(1); if (e.key === "ArrowLeft") move(-1); }}>
          <div className="flex items-center justify-between px-4 py-3"><p className="label">{at! + 1}/{images.length}</p><div className="flex">
            {images.length > 1 && <><button className="pill" onClick={() => move(-1)}>Previous</button><button className="pill -ml-px" onClick={() => move(1)}>Next</button></>}
            <button className="pill ml-3 w-11 px-0!" aria-label="Close image" onClick={() => setAt(null)}><CloseIcon size={18} /></button></div></div>
          <div ref={box} className="min-h-0 flex-1 overflow-auto overscroll-contain">
            <button type="button" aria-label={big ? "Zoom out" : "Zoom in"} className={`relative mx-auto block ${big ? "h-[220%] w-[220%] max-w-none cursor-zoom-out sm:w-[160%]" : "h-full w-full cursor-zoom-in"}`}
              onClick={(e) => { const r = e.currentTarget.getBoundingClientRect(), fx = (e.clientX - r.left) / r.width, fy = (e.clientY - r.top) / r.height; setBig(!big); if (!big) requestAnimationFrame(() => requestAnimationFrame(() => { const b = box.current; if (b) b.scrollTo({ left: fx * b.scrollWidth - b.clientWidth / 2, top: fy * b.scrollHeight - b.clientHeight / 2 }); })); }}>
              <Image src={img.url} alt={img.alt} fill quality={88} sizes={big ? "200vw" : "100vw"} className="object-contain" />
            </button>
          </div>
        </div>
      )}
    </Dialog>
  );
}

export function ProductView({ p, chart, initialColour }: { p: P; chart: Settings["sizeChart"]; initialColour?: string }) {
  const { add } = useStore(), router = useRouter();
  const [colour, setColour] = useState(() => (p.colors.find((c) => c.name.toLowerCase() === initialColour?.toLowerCase()) ?? p.colors.find((c) => p.variants.some((v) => v.color_id === c.id && v.stock > 0)) ?? p.colors[0])?.id);
  const [size, setSize] = useState<string | null>(null), [qty, setQty] = useState(1), [ask, setAsk] = useState(false), [guide, setGuide] = useState(false), [at, setAt] = useState<number | null>(null);
  const c = p.colors.find((k) => k.id === colour);
  const variants = useMemo(() => p.variants.filter((v) => v.color_id === colour), [p, colour]);
  const v = variants.find((x) => x.size === size);
  const images = useMemo(() => { const own = p.images.filter((i) => i.color_id === colour || i.color_id === null); return own.length ? own : p.images; }, [p, colour]);
  const soldOut = variants.every((x) => x.stock === 0), reel = useRef<HTMLDivElement>(null), [slide, setSlide] = useState(0);
  useEffect(() => { track("view_item", [{ id: p.id, name: p.name, price: p.price, qty: 1 }], p.price); }, [p]);
  useEffect(() => { reel.current?.scrollTo({ left: 0 }); setSlide(0); if (size && !variants.some((x) => x.size === size && x.stock > 0)) setSize(null); }, [colour]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (v && qty > v.stock) setQty(Math.max(1, v.stock)); }, [v, qty]);
  const pick = (id: number, name: string) => { setColour(id); history.replaceState(null, "", `?colour=${encodeURIComponent(name.toLowerCase())}`); };
  const act = (buy: boolean) => {
    if (!v) { setAsk(true); document.getElementById("sizes")?.scrollIntoView({ block: "center", behavior: "smooth" }); return; }
    track("add_to_cart", [{ id: p.id, name: p.name, price: p.price, qty }], p.price * qty);
    if (buy) router.push(`/checkout?buy=${v.id}x${qty}`); else add(v.id, qty);
  };
  const note = soldOut ? "Sold out in this colour" : !v ? (ask ? "Choose a size first" : "Choose a size to see stock") : v.stock <= 5 ? `Only ${v.stock} left in ${v.size}` : `In stock in ${v.size}`;
  return (
    <div className="wrap grid gap-8 pt-4 pb-20 lg:grid-cols-[1.65fr_1fr] lg:gap-14 lg:pt-8">
      <div className="min-w-0">
        <div ref={reel} onScroll={(e) => setSlide(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))} className="no-bar flex snap-x snap-mandatory overflow-x-auto max-lg:-mx-[clamp(1rem,4vw,3.5rem)] lg:grid lg:grid-cols-2 lg:gap-4 lg:overflow-visible">
          {images.map((i, n) => <div key={i.id} className="w-full shrink-0 snap-center"><Zoom img={i} priority={n === 0} onOpen={() => setAt(n)} /></div>)}
        </div>
        {images.length > 1 && <div aria-hidden className="mt-3 flex gap-1 lg:hidden">{images.map((i, n) => <span key={i.id} className={`h-0.5 flex-1 transition-colors ${n === slide ? "bg-ink" : "bg-line"}`} />)}</div>}
      </div>
      <div className="lg:sticky lg:top-40 lg:self-start">
        <div className="flex items-start justify-between gap-4"><h1 className="display text-[clamp(2rem,3.4vw,3.25rem)]">{p.name}</h1><WishButton id={p.id} name={p.name} className="-mt-1 shrink-0 border border-line" /></div>
        <p className="mt-4 text-xl tabular-nums"><Price price={p.price} regular={p.regular} /></p><p className="text-sm text-mute">Taxes included. Shipping worked out at checkout.</p>
        <p className="mt-6 max-w-prose">{p.description}</p>
        {p.colors.length > 0 && <fieldset className="mt-7"><legend className="mb-3 text-sm"><span className="label">Colour</span> <span className="ml-2 text-mute">{c?.name}</span></legend>
          <div className="flex flex-wrap gap-2">{p.colors.map((k) => { const thumb = p.images.find((i) => i.color_id === k.id); return (
            <button key={k.id} type="button" aria-pressed={k.id === colour} aria-label={k.name} onClick={() => pick(k.id, k.name)} className={`relative h-20 w-16 overflow-hidden border ${k.id === colour ? "border-ink ring-1 ring-ink" : "border-line hover:border-ink"}`} style={{ background: k.hex }}>{thumb && <Image src={thumb.url} alt="" fill sizes="64px" className="object-cover" />}</button>); })}</div></fieldset>}
        <fieldset id="sizes" className="mt-7 scroll-mt-48"><legend className="float-left mb-3 label">Size</legend><button type="button" className="link float-right text-sm" onClick={() => setGuide(true)}>Size chart</button>
          <div className="clear-both grid grid-cols-6">{variants.map((x, i) => (
            <button key={x.id} type="button" disabled={x.stock === 0} aria-pressed={x.size === size} aria-label={`${x.size}${x.stock === 0 ? ", sold out" : ""}`} onClick={() => { setSize(x.size); setAsk(false); }}
              className={`label relative h-12 border text-sm! ${i % 6 ? "-ml-px" : ""} ${i > 5 ? "-mt-px" : ""} ${x.size === size ? "z-10 border-ink bg-ink text-paper" : x.stock === 0 ? "border-line text-mute line-through" : ask ? "border-ink hover:bg-bone" : "border-line hover:z-10 hover:border-ink"}`}>{x.size}</button>))}</div></fieldset>
        <p role="status" className={`mt-3 text-sm ${ask && !v ? "font-medium text-[#b3261e]" : v && v.stock <= 5 ? "font-medium" : "text-mute"}`}>{note}</p>
        <div className="mt-6 flex gap-3"><Qty value={qty} max={v?.stock ?? 10} onChange={setQty} label="Quantity" /><button className="btn flex-1" disabled={soldOut} onClick={() => act(false)}>{soldOut ? "Sold out" : <>Add to bag <PlusIcon size={14} /></>}</button></div>
        <button className="btn btn-line mt-3 w-full" disabled={soldOut} onClick={() => act(true)}>Buy now <span className="arrow" /></button>
        <div className="mt-8 border-b border-line">
          {p.details && <details className="group border-t border-line" open><summary className="label flex list-none justify-between py-4">Fabric and fit <span className="transition-transform group-open:rotate-45"><PlusIcon size={16} /></span></summary><div className="pb-5 text-sm whitespace-pre-line">{p.details}</div></details>}
          <details className="group border-t border-line"><summary className="label flex list-none justify-between py-4">Shipping and returns <span className="transition-transform group-open:rotate-45"><PlusIcon size={16} /></span></summary><div className="pb-5 text-sm">We ship within India and you can follow your order online. Read the <a className="link" href="/policies/shipping">shipping policy</a> and <a className="link" href="/policies/returns">return policy</a>.</div></details>
        </div>
      </div>
      <Lightbox images={images} at={at} setAt={setAt} />
      <Dialog open={guide} onClose={() => setGuide(false)} label="Size chart" className="w-[min(40rem,calc(100vw-2rem))] animate-[rise_.4s_var(--ease-out)] bg-paper p-6 sm:p-10">
        <div className="mb-5 flex items-center justify-between"><h2 className="display text-3xl">Size chart</h2><button className="pill w-11 px-0!" aria-label="Close size chart" onClick={() => setGuide(false)}><CloseIcon size={18} /></button></div>
        <div className="overflow-x-auto"><table className="w-full text-left tabular-nums"><thead><tr className="label border-b border-ink">{chart.columns.map((h) => <th key={h} scope="col" className="py-3 pr-4">{h}</th>)}</tr></thead><tbody>{chart.rows.map((r) => <tr key={r[0]} className={`border-b border-line ${r[0] === size ? "bg-bone font-semibold" : ""}`}>{r.map((x, i) => i === 0 ? <th key={i} scope="row" className="label py-3 pr-4 pl-1">{x}</th> : <td key={i} className="py-3 pr-4">{x}</td>)}</tr>)}</tbody></table></div>
        <p className="mt-4 text-sm text-mute">{chart.note}</p>
      </Dialog>
    </div>
  );
}
