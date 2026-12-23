"use client";
import { useState } from "react";
import { api } from "./provider";
export function Subscribe({ topic = "newsletter", cta = "Join", done = "You are on the list." }: { topic?: string; cta?: string; done?: string }) {
  const [email, setEmail] = useState(""), [state, setState] = useState<"idle" | "busy" | "done">("idle"), [error, setError] = useState("");
  if (state === "done") return <p role="status" className="label border-y border-current py-5 text-base!">{done}</p>;
  return (
    <form noValidate onSubmit={async (e) => { e.preventDefault(); setState("busy"); setError(""); const r = await api("/api/subscribe", { email, topic }); setState(r.ok ? "done" : "idle"); if (!r.ok) setError(r.error ?? "Please try again."); }}>
      <div className="flex border-b border-current">
        <label className="flex-1"><span className="sr-only">Email address</span>
          <input type="email" required autoComplete="email" placeholder="Email address" value={email} onChange={(e) => setEmail(e.target.value)} aria-invalid={Boolean(error)} className="h-14 w-full bg-transparent text-lg placeholder:text-current placeholder:opacity-70 focus:outline-none" /></label>
        <button className="group label flex items-center gap-3 px-2 text-sm!" disabled={state === "busy"}>{state === "busy" ? "Joining" : cta}<span className="arrow" /></button>
      </div>
      <p role="alert" className="mt-2 text-sm">{error}</p>
    </form>
  );
}
