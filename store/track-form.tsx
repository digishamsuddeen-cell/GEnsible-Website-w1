"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { api } from "./provider";
type Saved = { id: string; token: string; at: number };
export function TrackForm() {
  const [id, setId] = useState(""), [phone, setPhone] = useState(""), [error, setError] = useState(""), [busy, setBusy] = useState(false), [recent, setRecent] = useState<Saved[]>([]);
  const router = useRouter();
  useEffect(() => { try { setRecent(JSON.parse(localStorage.getItem("gensible_orders") ?? "[]").slice(0, 5)); } catch {} }, []);
  return (
    <div className="grid gap-14 lg:grid-cols-2 lg:gap-20">
      <form noValidate className="space-y-4" onSubmit={async (e) => { e.preventDefault(); setBusy(true); setError(""); const r = await api<{ id: string; token: string }>("/api/track", { id, phone }); if (r.ok) router.push(`/order/${r.id}?t=${r.token}`); else { setError(r.error ?? "Please try again."); setBusy(false); } }}>
        <h2 className="display text-2xl">Find your order</h2>
        <label className="block"><span className="mb-1.5 block text-sm">Order ID</span><input className="field uppercase placeholder:text-mute" placeholder="GENSIBLE-270101-ABCDE" value={id} onChange={(e) => setId(e.target.value)} autoComplete="off" required /></label>
        <label className="block"><span className="mb-1.5 block text-sm">Mobile number used for the order</span><input className="field" type="tel" inputMode="numeric" autoComplete="tel-national" value={phone} onChange={(e) => setPhone(e.target.value)} required /></label>
        <p role="alert" className="text-sm text-[#b3261e]">{error}</p>
        <button className="btn" disabled={busy || !id.trim() || !phone.trim()}>{busy ? "Looking" : "Track order"} <span className="arrow" /></button>
      </form>
      <div><h2 className="display mb-4 text-2xl">On this device</h2>
        <ul className="border-t border-line">
          {recent.map((o) => <li key={o.id} className="border-b border-line"><Link href={`/order/${o.id}?t=${o.token}`} className="group flex items-center justify-between py-4"><span className="font-medium">{o.id}</span><span className="arrow" /></Link></li>)}
          <li className="border-b border-line"><Link href="/wishlist" className="group flex items-center justify-between py-4"><span className="font-medium">Wishlist</span><span className="arrow" /></Link></li>
        </ul>
        <p className="mt-4 text-sm text-mute">You do not need an account to shop. Orders placed in this browser are listed here.</p></div>
    </div>
  );
}
