"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { money, STATES } from "@/lib/format";
import type { Quote } from "@/lib/orders";
import { track } from "@/lib/track";
import { CodeForm, LineRow, Totals } from "./bag";
import { api, useStore } from "./provider";

type Reply = { placed?: boolean; id: string; token: string; code?: string; fields?: Record<string, string>; quote?: Quote; gateway?: { key: string; orderId: string; amount: number } };
const BLANK = { name: "", phone: "", email: "", address: "", landmark: "", city: "", state: "", pin: "" };
type Form = typeof BLANK;

const loadRazorpay = () => new Promise<boolean>((ok) => {
  if ((window as any).Razorpay) return ok(true);
  const s = document.createElement("script"); s.src = "https://checkout.razorpay.com/v1/checkout.js"; s.onload = () => ok(true); s.onerror = () => { s.remove(); ok(false); }; document.head.append(s);
});

function Field({ k, label, form, set, errors, ...rest }: { k: keyof Form; label: string; form: Form; set: (k: keyof Form, v: string) => void; errors: Record<string, string> } & Omit<React.InputHTMLAttributes<HTMLInputElement>, "form">) {
  return (
    <label className="block"><span className="mb-1.5 block text-sm">{label}</span>
      <input className="field" name={k} value={form[k]} onChange={(e) => set(k, e.target.value)} aria-invalid={Boolean(errors[k])} aria-describedby={errors[k] ? `${k}-e` : undefined} {...rest} />
      {errors[k] && <span id={`${k}-e`} className="mt-1 block text-sm text-[#b3261e]">{errors[k]}</span>}</label>
  );
}

export function Checkout({ buy, cod, online }: { buy: { variantId: number; qty: number } | null; cod: boolean; online: boolean }) {
  const st = useStore(), router = useRouter();
  const [form, setForm] = useState<Form>(BLANK), [method, setMethod] = useState<"cod" | "razorpay">(online ? "razorpay" : "cod");
  const [errors, setErrors] = useState<Record<string, string>>({}), [message, setMessage] = useState(""), [busy, setBusy] = useState<"" | "placing" | "paying">("");
  const [solo, setSolo] = useState<Quote | null>(null), [soloError, setSoloError] = useState("");
  const attempt = useRef({ key: "", sig: "" }), top = useRef<HTMLDivElement>(null), begun = useRef(false);
  const items = buy ? [buy] : st.items, quote = buy ? solo : st.quote;

  const loadSolo = useCallback(async () => {
    if (!buy) return;
    const r = await api<{ quote: Quote }>("/api/quote", { items: [buy], code: st.code });
    if (r.ok) { setSolo(r.quote); setSoloError(r.quote.lines.length ? "" : "This item is no longer available."); } else setSoloError(r.error ?? "Please try again.");
  }, [buy?.variantId, buy?.qty, st.code]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (st.ready) loadSolo(); }, [loadSolo, st.ready]);
  useEffect(() => { try { setForm({ ...BLANK, ...JSON.parse(localStorage.getItem("gensible_details") ?? "{}") }); } catch {} }, []);
  useEffect(() => { if (quote?.lines.length && !begun.current) { begun.current = true; track("begin_checkout", quote.lines.map((l) => ({ id: l.productId, name: l.name, price: l.price, qty: l.qty })), quote.total); } }, [quote]);

  const set = (k: keyof Form, v: string) => { setForm((f) => ({ ...f, [k]: v })); setErrors(({ [k]: _, ...e }) => e); };
  const finish = (id: string, token: string) => {
    try {
      const old = JSON.parse(localStorage.getItem("gensible_orders") ?? "[]").filter((o: any) => o.id !== id);
      localStorage.setItem("gensible_orders", JSON.stringify([{ id, token, at: Date.now() }, ...old].slice(0, 20)));
      localStorage.setItem("gensible_details", JSON.stringify(form));
    } catch {}
    if (quote) track("purchase", quote.lines.map((l) => ({ id: l.productId, name: l.name, price: l.price, qty: l.qty })), quote.total, { transaction_id: id });
    router.replace(`/order/${id}?t=${token}`);
    if (!buy) st.clear(); else st.setCode("");
  };
  const stop = (text: string) => { setBusy(""); setMessage(text); top.current?.scrollIntoView({ block: "center", behavior: "smooth" }); };

  async function pay(r: Reply) {
    if (!(await loadRazorpay())) { await api("/api/checkout/cancel", { id: r.id, token: r.token }); attempt.current.key = ""; return stop("The payment window could not load. Check your connection or turn off blockers, then try again. You have not been charged."); }
    setBusy("paying");
    let settled = false;
    const rz = new (window as any).Razorpay({
      key: r.gateway!.key, order_id: r.gateway!.orderId, amount: r.gateway!.amount, currency: "INR", name: "GENSIBLE", description: r.id,
      prefill: { name: form.name, email: form.email, contact: form.phone }, theme: { color: "#0a0a0a" },
      handler: async (p: unknown) => {
        settled = true; setBusy("placing");
        const v = await api<{ id: string; token: string }>("/api/razorpay/verify", p);
        if (v.ok) finish(v.id, v.token); else stop(`${v.error ?? "We could not confirm the payment."} Your order reference is ${r.id}. Please do not pay again.`);
      },
      modal: { ondismiss: async () => {
        if (settled) return;
        const c = await api<{ placed: boolean }>("/api/checkout/cancel", { id: r.id, token: r.token });
        attempt.current.key = "";
        if (c.placed) finish(r.id, r.token); else stop("Payment was not completed, so no order was placed.");
      } },
    });
    rz.open();
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!quote || busy) return;
    setBusy("placing"); setMessage(""); setErrors({});
    const body = { ...form, method, items, code: quote.code ?? "", expectedTotal: quote.total };
    const sig = JSON.stringify(body);
    // The same details reuse the same key, so a retry after a dropped connection cannot order twice.
    if (attempt.current.sig !== sig || !attempt.current.key) attempt.current = { sig, key: crypto.randomUUID() };
    const r = await api<Reply>("/api/checkout", { ...body, idempotencyKey: attempt.current.key });
    if (r.ok) return r.placed ? finish(r.id, r.token) : pay(r);
    if (r.fields) { setErrors(r.fields); const first = Object.keys(BLANK).find((k) => r.fields![k]); (document.getElementsByName(first ?? "")[0] as HTMLElement | undefined)?.focus(); setBusy(""); setMessage(first ? "" : Object.values(r.fields)[0]); return; }
    if (r.code) { attempt.current.key = ""; if (buy) loadSolo(); else st.refresh(); }
    stop(r.error ?? "Please try again.");
  }

  if (!st.ready) return <div className="h-96" />;
  if (!items.length && !busy) return <div><p className="mb-8 text-lg">Your bag is empty.</p><Link href="/shop" className="btn">Shop the collection <span className="arrow" /></Link></div>;
  const err = buy ? soloError : st.error, F = { form, set, errors };
  const radio = (v: "cod" | "razorpay", title: string, text: string) => (
    <label className={`flex cursor-pointer items-start gap-4 border p-5 ${method === v ? "z-10 border-ink ring-1 ring-ink" : "border-line"}`}><input type="radio" name="method" checked={method === v} onChange={() => setMethod(v)} className="mt-1 size-4 accent-ink" /><span><span className="label block text-sm!">{title}</span><span className="text-sm text-mute">{text}</span></span></label>
  );
  return (
    <form noValidate onSubmit={submit} className="grid gap-12 lg:grid-cols-[1.25fr_1fr] lg:gap-20">
      <div>
        <div ref={top} role="alert">{message && <p className="mb-8 border border-[#b3261e] p-4 text-[#b3261e]">{message}</p>}</div>
        <fieldset disabled={Boolean(busy)} className="grid gap-4 sm:grid-cols-2"><legend className="display mb-5 text-2xl">Contact</legend>
          <div className="sm:col-span-2"><Field k="name" label="Full name" autoComplete="name" {...F} /></div>
          <Field k="phone" label="Mobile number" type="tel" inputMode="tel" autoComplete="tel-national" {...F} /><Field k="email" label="Email address" type="email" autoComplete="email" {...F} /></fieldset>
        <fieldset disabled={Boolean(busy)} className="mt-12 grid gap-4 sm:grid-cols-6"><legend className="display mb-5 text-2xl">Delivery</legend>
          <label className="block sm:col-span-6"><span className="mb-1.5 block text-sm">Complete address</span><textarea name="address" rows={3} autoComplete="street-address" className="field" value={form.address} onChange={(e) => set("address", e.target.value)} aria-invalid={Boolean(errors.address)} aria-describedby={errors.address ? "address-e" : undefined} />{errors.address && <span id="address-e" className="mt-1 block text-sm text-[#b3261e]">{errors.address}</span>}</label>
          <div className="sm:col-span-6"><Field k="landmark" label="Landmark (optional)" autoComplete="off" {...F} /></div>
          <div className="sm:col-span-2"><Field k="pin" label="PIN code" inputMode="numeric" maxLength={6} autoComplete="postal-code" {...F} /></div>
          <div className="sm:col-span-2"><Field k="city" label="City" autoComplete="address-level2" {...F} /></div>
          <label className="block sm:col-span-2"><span className="mb-1.5 block text-sm">State</span><select name="state" autoComplete="address-level1" className="field" value={form.state} onChange={(e) => set("state", e.target.value)} aria-invalid={Boolean(errors.state)} aria-describedby={errors.state ? "state-e" : undefined}><option value="">Choose</option>{STATES.map((s) => <option key={s}>{s}</option>)}</select>{errors.state && <span id="state-e" className="mt-1 block text-sm text-[#b3261e]">{errors.state}</span>}</label></fieldset>
        <fieldset disabled={Boolean(busy)} className="mt-12"><legend className="display mb-5 text-2xl">Payment</legend>
          <div className="grid gap-3">{online && radio("razorpay", "Pay online", "UPI, cards, net banking and wallets, through Razorpay")}{cod && radio("cod", "Cash on Delivery", "Pay the courier when your parcel arrives")}{!online && !cod && <p>We are not taking orders right now. Please check back soon.</p>}</div></fieldset>
      </div>
      <section aria-label="Order summary" className="lg:sticky lg:top-44 lg:self-start"><h2 className="display text-2xl">Your order</h2>
        {err ? <div className="py-6"><p>{err}</p><button type="button" className="btn mt-4" onClick={() => (buy ? loadSolo() : st.refresh())}>Try again</button></div> : !quote ? <div className="my-5 h-28 animate-pulse bg-bone" /> : (
          <>
            <ul>{quote.lines.map((l) => <LineRow key={l.variantId} l={l} editable={!buy && !busy} />)}</ul>
            <div className="space-y-5 py-5"><CodeForm quote={quote} /><Totals q={quote} />
              <button className="btn w-full" disabled={Boolean(busy) || !quote.payable || (!buy && st.busy) || (!online && !cod)}>{busy === "paying" ? "Waiting for payment" : busy ? "Placing your order" : method === "cod" ? `Place order, ${money(quote.total)} on delivery` : `Pay ${money(quote.total)}`}</button>
              <p className="text-sm text-mute">By ordering you accept our <Link href="/policies/terms" className="link" target="_blank">terms</Link> and <Link href="/policies/returns" className="link" target="_blank">return policy</Link>.</p></div>
          </>
        )}</section>
    </form>
  );
}
