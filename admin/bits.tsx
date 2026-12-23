import type { ReactNode } from "react";
export const Page = ({ title, actions, children }: { title: string; actions?: ReactNode; children: ReactNode }) => <><div className="no-print mb-8 flex flex-wrap items-center justify-between gap-4"><h1 className="display text-3xl lg:text-4xl">{title}</h1><div className="flex flex-wrap gap-2">{actions}</div></div>{children}</>;
const TONE: Record<string, string> = { Pending: "border-ink", Confirmed: "bg-bone border-line", Packed: "bg-bone border-line", Shipped: "bg-bone border-line", Delivered: "bg-ink text-paper border-ink", Cancelled: "border-line text-mute line-through", Failed: "border-[#b3261e] text-[#b3261e]", Synced: "bg-ink text-paper border-ink", Waiting: "border-ink", "Not connected": "border-line text-mute" };
export const Tag = ({ children }: { children: string }) => <span className={`inline-block border px-2 py-0.5 text-xs font-medium whitespace-nowrap ${TONE[children] ?? "border-line"}`}>{children}</span>;
export const F = ({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) => <label className="block"><span className="mb-1.5 block text-sm">{label}</span>{children}{hint && <span className="mt-1 block text-sm text-mute">{hint}</span>}</label>;
export const th = "py-3 pr-4 text-left text-sm font-medium text-mute whitespace-nowrap";
export const td = "py-3.5 pr-4 align-top";
