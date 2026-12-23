import type { Metadata } from "next";
import { Checkout } from "@/components/store/checkout";
import { razorpayReady } from "@/lib/razorpay";
import { getSettings } from "@/lib/settings";
import { showcase } from "@/lib/site";
import Link from "next/link";
export const metadata: Metadata = { title: "Checkout", robots: { index: false } };
export default async function Page({ searchParams }: { searchParams: Promise<{ buy?: string }> }) {
  const m = /^(\d{1,9})x(\d{1,2})$/.exec(String((await searchParams).buy ?? "")), s = await getSettings();
  const buy = m ? { variantId: Number(m[1]), qty: Math.max(1, Math.min(10, Number(m[2]))) } : null;
  if (showcase()) return <div className="wrap min-h-[60vh] pt-10 pb-24 lg:pt-14"><h1 className="display mb-6 text-[clamp(2.5rem,7vw,6rem)]">Opening soon</h1><p className="max-w-lg text-lg">You can look around, but ordering is not open yet. Your bag stays saved in this browser.</p><Link href="/shop" className="btn mt-9">Back to the shop <span className="arrow" /></Link></div>;
  return <div className="wrap pt-10 pb-24 lg:pt-14"><h1 className="display mb-10 text-[clamp(2.5rem,7vw,6rem)]">Checkout</h1><Checkout buy={buy} cod={s.shipping.codEnabled} online={razorpayReady()} /></div>;
}
