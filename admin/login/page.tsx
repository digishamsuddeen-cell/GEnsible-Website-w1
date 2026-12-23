import { redirect } from "next/navigation";
import { loginAction } from "../actions";
import { ActionForm } from "@/components/admin/ui";
import { F } from "@/components/admin/bits";
import { Symbol } from "@/components/wordmark";
import { currentAdmin } from "@/lib/auth";
import { showcase } from "@/lib/site";
export default async function Page() {
  if (await currentAdmin()) redirect("/admin");
  return <main className="grid min-h-dvh place-items-center bg-bone p-4"><div className="w-full max-w-sm bg-paper p-8 sm:p-10"><Symbol className="mb-8 h-10 w-auto" /><h1 className="display mb-6 text-3xl">Admin sign in</h1>
    {showcase() ? <p>The admin opens once a database is connected. In Vercel, add <code>DATABASE_URL</code> and the two <code>ADMIN_INITIAL_</code> values, then deploy again. SETUP.md has the steps.</p> : <ActionForm action={loginAction} submit="Sign in"><F label="Username"><input className="field" name="username" autoComplete="username" autoCapitalize="characters" required /></F><F label="Password"><input className="field" name="password" type="password" autoComplete="current-password" required /></F></ActionForm>}</div></main>;
}
