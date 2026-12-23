"use client";
import { usePathname } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import type { Quote } from "@/lib/orders";

export type BagItem = { variantId: number; qty: number };
type Store = {
  ready: boolean; items: BagItem[]; count: number; code: string; quote: Quote | null; busy: boolean; error: string | null; notice: string | null;
  open: boolean; setOpen: (v: boolean) => void; add: (variantId: number, qty: number) => void; setQty: (variantId: number, qty: number) => void;
  setCode: (c: string) => void; clear: () => void; refresh: () => void; wishlist: number[]; toggleWish: (id: number) => void;
};
const Ctx = createContext<Store | null>(null);
const never = () => () => {};
/** Parts of the page hydrate at different times. Each one sees an empty bag until it has matched the server HTML. */
export const useStore = (): Store => {
  const s = useContext(Ctx);
  if (!s) throw new Error("StoreProvider missing");
  const hydrated = useSyncExternalStore(never, () => true, () => false);
  return hydrated ? s : { ...s, ready: false, items: [], count: 0, wishlist: [], quote: null };
};

const read = <T,>(k: string, fallback: T): T => { try { return JSON.parse(localStorage.getItem(k) ?? "") ?? fallback; } catch { return fallback; } };
const write = (k: string, v: unknown) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
export async function api<T = any>(url: string, body: unknown, signal?: AbortSignal): Promise<T & { ok: boolean; error?: string }> {
  try {
    const r = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), signal });
    return await r.json();
  } catch (e) {
    if ((e as Error).name === "AbortError") throw e;
    return { ok: false, error: "You appear to be offline. Check your connection and try again.", offline: true } as any;
  }
}

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [items, setItems] = useState<BagItem[]>([]);
  const [wishlist, setWish] = useState<number[]>([]);
  const [code, setCodeState] = useState("");
  const [quote, setQuote] = useState<Quote | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [tick, setTick] = useState(0);
  const path = usePathname();

  useEffect(() => {
    const load = () => {
      setItems(read<BagItem[]>("gensible_bag", []).filter((i) => Number.isInteger(i?.variantId) && i?.qty > 0));
      setWish(read<number[]>("gensible_wishlist", []).filter(Number.isInteger));
      setCodeState(String(read("gensible_code", "")));
    };
    load(); setReady(true);
    const onStorage = (e: StorageEvent) => e.key?.startsWith("gensible_") && load();
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);
  useEffect(() => setOpen(false), [path]);

  const save = useCallback((next: BagItem[]) => { setItems(next); write("gensible_bag", next); }, []);
  const itemsRef = useRef(items); itemsRef.current = items;

  const add = useCallback((variantId: number, qty: number) => {
    const cur = itemsRef.current, has = cur.find((i) => i.variantId === variantId);
    save(has ? cur.map((i) => (i === has ? { ...i, qty: Math.min(10, i.qty + qty) } : i)) : [...cur, { variantId, qty }]);
    setNotice(null); setOpen(true);
  }, [save]);
  const setQty = useCallback((variantId: number, qty: number) =>
    save(qty < 1 ? itemsRef.current.filter((i) => i.variantId !== variantId) : itemsRef.current.map((i) => (i.variantId === variantId ? { ...i, qty: Math.min(10, qty) } : i))), [save]);
  const setCode = useCallback((c: string) => { setCodeState(c); write("gensible_code", c); }, []);
  const clear = useCallback(() => { save([]); setCode(""); setQuote(null); }, [save, setCode]);
  const refresh = useCallback(() => setTick((t) => t + 1), []);
  const toggleWish = useCallback((id: number) => setWish((w) => { const n = w.includes(id) ? w.filter((x) => x !== id) : [id, ...w]; write("gensible_wishlist", n); return n; }), []);

  const key = JSON.stringify(items), needed = open || path === "/checkout";
  useEffect(() => {
    if (!ready || !needed) return;
    if (!items.length) { setQuote(null); setError(null); return; }
    const ctl = new AbortController();
    setBusy(true);
    const t = setTimeout(async () => {
      try {
        const r = await api<{ quote: Quote }>("/api/quote", { items, code }, ctl.signal);
        if (r.ok) {
          setQuote(r.quote); setError(null);
          const live = new Set(r.quote.lines.map((l) => l.variantId));
          if (items.some((i) => !live.has(i.variantId))) { save(items.filter((i) => live.has(i.variantId))); setNotice("An item that is no longer sold was removed from your bag."); }
        } else setError(r.error ?? "Your bag could not be loaded.");
        setBusy(false);
      } catch {}
    }, 120);
    return () => { clearTimeout(t); ctl.abort(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, code, needed, ready, tick]);

  const value = useMemo<Store>(() => ({ ready, items, count: items.reduce((n, i) => n + i.qty, 0), code, quote, busy, error, notice, open, setOpen, add, setQty, setCode, clear, refresh, wishlist, toggleWish }),
    [ready, items, code, quote, busy, error, notice, open, add, setQty, setCode, clear, refresh, wishlist, toggleWish]);
  return <Ctx value={value}>{children}</Ctx>;
}
