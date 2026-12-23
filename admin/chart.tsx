"use client";
import { useState } from "react";
import { money } from "@/lib/format";
export type Point = { label: string; full: string; revenue: number; orders: number };
/** One measure, one axis: revenue as bars. Orders are in the readout and the table. */
export function SalesChart({ data }: { data: Point[] }) {
  const [at, setAt] = useState<number | null>(null);
  const peak = Math.max(...data.map((d) => d.revenue), 1), mag = 10 ** Math.floor(Math.log10(peak)), top = Math.ceil(peak / (mag / 2)) * (mag / 2);
  const W = 900, H = 240, L = 64, B = 26, step = (W - L) / data.length, bw = Math.min(24, Math.max(1.5, step - 2)), y = (v: number) => H - B - (v / top) * (H - B - 12);
  const every = Math.ceil(data.length / 8), d = at === null ? null : data[at];
  const bar = (x: number, v: number) => { const t = y(v), b = H - B, r = Math.min(4, bw / 2, b - t); return `M${x} ${b}V${t + r}Q${x} ${t} ${x + r} ${t}H${x + bw - r}Q${x + bw} ${t} ${x + bw} ${t + r}V${b}Z`; };
  return (
    <div>
      <p className="mb-2 h-6 text-sm tabular-nums" aria-live="polite">{d ? <><strong>{money(d.revenue)}</strong> from {d.orders} order{d.orders === 1 ? "" : "s"}, {d.full}</> : <span className="text-mute">Hover a bar, or focus the chart and use the arrow keys, for its figures.</span>}</p>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label={`Revenue by period, highest ${money(Math.max(...data.map((x) => x.revenue)))}`} tabIndex={0} onMouseLeave={() => setAt(null)} onBlur={() => setAt(null)}
        onKeyDown={(e) => { const k = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0; if (k) { e.preventDefault(); setAt((i) => Math.max(0, Math.min(data.length - 1, i === null ? (k > 0 ? 0 : data.length - 1) : i + k))); } }}>
        {[0, 0.5, 1].map((f) => <g key={f}><line x1={L} x2={W} y1={y(top * f)} y2={y(top * f)} stroke="var(--color-line)" /><text x={L - 10} y={y(top * f) + 4} textAnchor="end" fontSize="12" fill="var(--color-mute)">{money(top * f)}</text></g>)}
        {data.map((p, i) => { const x = L + i * step; return (
          <g key={i} onMouseEnter={() => setAt(i)} onClick={() => setAt(i)}><rect x={x} y={0} width={step} height={H - B} fill={i === at ? "var(--color-bone)" : "transparent"} />{p.revenue > 0 && <path d={bar(x + (step - bw) / 2, p.revenue)} fill="var(--color-ink)" />}
            {i % every === 0 && <text x={x + step / 2} y={H - 6} textAnchor="middle" fontSize="12" fill="var(--color-mute)">{p.label}</text>}</g>); })}
      </svg>
      <details className="mt-3"><summary className="link inline-block text-sm">Show as table</summary><div className="mt-3 max-h-72 overflow-auto"><table className="w-full max-w-md text-sm tabular-nums"><thead><tr className="border-b border-ink text-left"><th className="py-2">Period</th><th>Orders</th><th className="text-right">Revenue</th></tr></thead><tbody>{data.map((p, i) => <tr key={i} className="border-b border-line"><td className="py-1.5">{p.full}</td><td>{p.orders}</td><td className="text-right">{money(p.revenue)}</td></tr>)}</tbody></table></div></details>
    </div>
  );
}
