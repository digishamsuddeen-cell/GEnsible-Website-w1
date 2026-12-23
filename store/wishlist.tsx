"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import type { Card } from "@/lib/catalog";
import { ProductCard } from "./card";
import { api, useStore } from "./provider";
export function Wishlist() {
  const { wishlist, ready } = useStore();
  const [items, setItems] = useState<Card[] | null>(null), [error, setError] = useState("");
  const key = [...wishlist].sort().join();
  useEffect(() => { if (!ready) return; if (!key) { setItems([]); return; } api<{ items: Card[] }>("/api/products", { ids: key.split(",").map(Number) }).then((r) => (r.ok ? setItems(r.items) : setError(r.error ?? "Please try again."))); }, [key, ready]);
  const shown = wishlist.map((id) => items?.find((p) => p.id === id)).filter((p): p is Card => Boolean(p));
  if (error) return <p role="alert">{error}</p>;
  if (!items) return <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">{[1, 2].map((i) => <div key={i} className="aspect-4/5 animate-pulse bg-bone" />)}</div>;
  if (!shown.length) return <div><p className="mb-8 max-w-md text-lg">Tap the heart on any style to keep it here. Saved items stay on this device.</p><Link href="/shop" className="btn">Shop the collection <span className="arrow" /></Link></div>;
  return <div className="grid grid-cols-2 gap-x-4 gap-y-10 lg:grid-cols-4 lg:gap-x-5">{shown.map((p) => <ProductCard key={p.id} p={p} />)}</div>;
}
