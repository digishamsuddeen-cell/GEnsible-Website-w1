"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useActionState, useRef, useState, useTransition } from "react";
import type { Result } from "@/app/admin/actions";
import { Dialog } from "../store/dialog";

export const Notice = ({ r }: { r: Result }) => <p role="status" className={`text-sm ${r && !r.ok ? "text-[#b3261e]" : "text-[#1b6b3a]"}`}>{r?.message}</p>;

export function ActionForm({ action, children, submit = "Save", className = "space-y-4", reset }: { action: (p: Result, f: FormData) => Promise<Result>; children: React.ReactNode; submit?: string; className?: string; reset?: boolean }) {
  const ref = useRef<HTMLFormElement>(null);
  const [r, go, busy] = useActionState(async (p: Result, f: FormData) => { const x = await action(p, f); if (x?.ok && reset) ref.current?.reset(); return x; }, null);
  // onSubmit rather than the action prop, so a rejected form keeps what was typed.
  const [, start] = useTransition();
  return (
    <form ref={ref} className={className} onSubmit={(e) => { e.preventDefault(); const f = new FormData(e.currentTarget); start(() => go(f)); }}>
      {children}
      <div className="flex flex-wrap items-center gap-4"><button className="btn min-h-11!" disabled={busy}>{busy ? "Working" : submit}</button><Notice r={r} /></div>
    </form>
  );
}

export function ActButton({ act, children, confirm, className = "link text-sm", then }: { act: () => Promise<Result>; children: React.ReactNode; confirm?: { title: string; text: string; yes: string }; className?: string; then?: string }) {
  const [busy, start] = useTransition(), [r, setR] = useState<Result>(null), [ask, setAsk] = useState(false), router = useRouter();
  const go = () => start(async () => { const x = await act(); setR(x); if (x?.ok) { setAsk(false); if (then) router.push(then); } });
  return (
    <>
      <button type="button" className={className} disabled={busy} onClick={() => (confirm ? (setR(null), setAsk(true)) : go())}>{busy && !ask ? "Working" : children}</button>
      {!confirm && r && <span role="status" className={`ml-3 text-sm ${r.ok ? "text-[#1b6b3a]" : "text-[#b3261e]"}`}>{r.message}</span>}
      {confirm && <Dialog open={ask} onClose={() => setAsk(false)} label={confirm.title} className="w-[min(28rem,calc(100vw-2rem))] bg-paper p-8 text-left">
        <h2 className="display text-2xl">{confirm.title}</h2><p className="mt-3 mb-6 whitespace-normal">{confirm.text}</p>
        <div className="flex gap-3"><button type="button" className="btn min-h-11!" disabled={busy} onClick={go}>{busy ? "Working" : confirm.yes}</button><button type="button" className="btn btn-line min-h-11!" onClick={() => setAsk(false)}>Cancel</button></div>
        {r && !r.ok && <p role="alert" className="mt-4 text-sm text-[#b3261e]">{r.message}</p>}
      </Dialog>}
    </>
  );
}

const NAV = [["Dashboard", "/admin"], ["Orders", "/admin/orders"], ["Products", "/admin/products"], ["Categories", "/admin/categories"], ["Discounts", "/admin/discounts"], ["Website", "/admin/website"], ["Google Sheets", "/admin/sheets"], ["Subscribers", "/admin/subscribers"]] as const;
export function Nav() {
  const p = usePathname();
  return <nav aria-label="Admin" className="no-bar flex gap-x-1 overflow-x-auto lg:flex-col">{NAV.map(([n, h]) => { const on = h === "/admin" ? p === h : p.startsWith(h); return <Link key={h} href={h} aria-current={on ? "page" : undefined} className={`px-3 py-2.5 text-[.9375rem] whitespace-nowrap ${on ? "bg-ink text-paper" : "hover:bg-bone"}`}>{n}</Link>; })}</nav>;
}

export async function upload(file: File): Promise<{ url: string; width: number; height: number }> {
  let body: Blob = file;
  // Hosts cap request size at about 4.5 MB, so large photos are resized in the browser first.
  if (file.size > 3_500_000) {
    const bmp = await createImageBitmap(file).catch(() => null);
    if (bmp) {
      const k = Math.min(1, 2400 / Math.max(bmp.width, bmp.height)), c = document.createElement("canvas");
      c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k); c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height);
      body = (await new Promise<Blob | null>((r) => c.toBlob(r, "image/webp", 0.9))) ?? file;
    }
  }
  const res = await fetch("/api/admin/upload", { method: "POST", body, headers: { "Content-Type": "application/octet-stream" } });
  const r = await res.json().catch(() => ({ ok: false, error: "The upload failed. Try a smaller image." }));
  if (!r.ok) throw new Error(r.error);
  return r;
}

export function ImageField({ value, onChange, label = "Image" }: { value: string; onChange: (url: string, w: number, h: number) => void; label?: string }) {
  const [busy, setBusy] = useState(false), [error, setError] = useState("");
  return (
    <div><span className="mb-1.5 block text-sm">{label}</span>
      <div className="flex items-center gap-4">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {value ? <img src={value} alt="" className="h-24 w-20 border border-line bg-plate object-contain" /> : <span className="grid h-24 w-20 place-items-center border border-line text-xs text-mute">None</span>}
        <div className="space-y-2"><label className="pill cursor-pointer focus-within:outline-2">{busy ? "Uploading" : value ? "Replace" : "Upload"}<input type="file" accept="image/*" className="sr-only" disabled={busy} onChange={async (e) => { const f = e.target.files?.[0]; e.target.value = ""; if (!f) return; setBusy(true); setError(""); try { const r = await upload(f); onChange(r.url, r.width, r.height); } catch (x) { setError((x as Error).message); } setBusy(false); }} /></label>
          {value && <button type="button" className="link block text-sm" onClick={() => onChange("", 0, 0)}>Remove</button>}</div></div>
      {error && <p role="alert" className="mt-1 text-sm text-[#b3261e]">{error}</p>}</div>
  );
}
