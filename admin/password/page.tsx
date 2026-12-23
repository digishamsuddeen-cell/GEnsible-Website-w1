import { logoutAction, passwordAction } from "../actions";
import { ActionForm } from "@/components/admin/ui";
import { F } from "@/components/admin/bits";
import { requireAdmin } from "@/lib/auth";
export default async function Page() {
  const u = await requireAdmin({ duringPasswordChange: true });
  return <main className="grid min-h-dvh place-items-center bg-bone p-4"><div className="w-full max-w-md bg-paper p-8 sm:p-10"><h1 className="display mb-3 text-3xl">{u.must_change_password ? "Set your own password" : "Change password"}</h1>
    <p className="mb-6">{u.must_change_password ? "The starting password was only for setup. Choose a new one to open the admin panel." : "You will stay signed in here and be signed out everywhere else."}</p>
    <ActionForm action={passwordAction} submit="Save password"><input type="hidden" name="username" autoComplete="username" defaultValue={u.username} /><F label="Current password"><input className="field" name="current" type="password" autoComplete="current-password" required /></F><F label="New password" hint="At least 10 characters."><input className="field" name="next" type="password" autoComplete="new-password" minLength={10} required /></F><F label="Repeat new password"><input className="field" name="confirm" type="password" autoComplete="new-password" required /></F></ActionForm>
    <form action={logoutAction} className="mt-6"><button className="link text-sm">Sign out</button></form></div></main>;
}
