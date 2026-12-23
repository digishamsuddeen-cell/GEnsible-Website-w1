import type { Metadata } from "next";
import { Wishlist } from "@/components/store/wishlist";
export const metadata: Metadata = { title: "Wishlist", robots: { index: false } };
export default function Page() { return <div className="wrap pt-10 pb-24 lg:pt-16"><h1 className="display mb-10 text-[clamp(2.75rem,9vw,8rem)]">Wishlist</h1><Wishlist /></div>; }
