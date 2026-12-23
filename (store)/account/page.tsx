import type { Metadata } from "next";
import { TrackForm } from "@/components/store/track-form";
export const metadata: Metadata = { title: "Your orders", description: "Track a GENSIBLE order with your order ID and mobile number." };
export default function Page() { return <div className="wrap pt-10 pb-24 lg:pt-16"><h1 className="display mb-12 text-[clamp(2.75rem,9vw,8rem)]">Your orders</h1><TrackForm /></div>; }
