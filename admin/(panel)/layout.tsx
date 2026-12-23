import Link from "next/link";
import { after } from "next/server";
import { logoutAction } from "../actions";
import { Nav } from "@/components/admin/ui";
import { Symbol, Wordmark } from "@/components/wordmark";
import { requireAdmin } from "@/lib/auth";
import { releaseExpired } from "@/lib/orders";
import { retryDue } from "@/lib/sheets";
export default async function Panel({ children }: { children: React.ReactNode }) {
  const u = await requireAdmin();
  after(async () => { await releaseExpired(); await retryDue(10); });
  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[14rem_1fr]">
      <aside className="no-print border-b border-line p-4 lg:sticky lg:top-0 lg:flex lg:h-dvh lg:flex-col lg:border-r lg:border-b-0">
        <Link href="/admin" className="mb-4 flex items-center gap-2 px-3 lg:mt-2 lg:mb-8"><Symbol className="h-5 w-auto" title="" /><Wordmark className="h-3 w-auto" /></Link><Nav />
        <div className="mt-4 flex gap-4 px-3 text-sm lg:mt-auto lg:flex-col lg:gap-2"><Link href="/" target="_blank" className="hover:underline">View shop</Link><Link href="/admin/password" className="hover:underline">Change password</Link><form action={logoutAction}><button className="hover:underline">Sign out {u.username}</button></form></div>
      </aside>
      <main className="min-w-0 p-4 py-8 sm:p-8 lg:p-12">{children}</main>
    </div>
  );
}
