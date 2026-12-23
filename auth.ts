import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { q } from "./db";
import { hashPassword, verifyPassword } from "./password";
import { allow, clientIp } from "./ratelimit";

const COOKIE = "gensible_admin";
const HOURS = 12;
const sha = (t: string) => createHash("sha256").update(t).digest("hex");
let decoy: Promise<string> | undefined;

async function startSession(userId: number) {
  const token = randomBytes(32).toString("base64url");
  await q("delete from admin_sessions where expires_at < now()");
  await q("insert into admin_sessions (token_hash, user_id, expires_at) values ($1,$2, now() + make_interval(hours => $3))", [sha(token), userId, HOURS]);
  (await cookies()).set(COOKIE, token, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "strict", path: "/", maxAge: HOURS * 3600 });
}

export async function signIn(username: string, password: string): Promise<string | null> {
  const name = username.trim().toUpperCase();
  const ip = clientIp(await headers());
  const ok = (await allow(`login:${ip}:${name}`, 5, 900)) && (await allow(`login:${ip}`, 20, 900)) && (await allow(`login-user:${name}`, 60, 900));
  if (!ok) return "Too many attempts. Wait 15 minutes and try again.";
  const [user] = await q("select id, password_hash from admin_users where username = $1", [name]);
  // Always do the hash work, so timing does not reveal which usernames exist.
  decoy ??= hashPassword(randomBytes(16).toString("hex"));
  const valid = await verifyPassword(password, user?.password_hash ?? (await decoy));
  if (!user || !valid) return "Username or password is incorrect.";
  await q("delete from rate_limits where key = $1", [`login:${ip}:${name}`]);
  await startSession(user.id);
  return null;
}

export const currentAdmin = cache(async () => {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  const [u] = await q<{ id: number; username: string; must_change_password: boolean }>(
    "select u.id, u.username, u.must_change_password from admin_sessions s join admin_users u on u.id = s.user_id where s.token_hash = $1 and s.expires_at > now()",
    [sha(token)],
  );
  return u ?? null;
});

/** Call first in every admin page and action. Layouts alone do not protect actions. */
export async function requireAdmin(opts: { duringPasswordChange?: boolean } = {}) {
  const u = await currentAdmin();
  if (!u) redirect("/admin/login");
  if (u.must_change_password && !opts.duringPasswordChange) redirect("/admin/password");
  return u;
}

/** For route handlers, where a redirect would be the wrong answer. */
export async function adminOrNull() {
  const u = await currentAdmin();
  return u && !u.must_change_password ? u : null;
}

export async function signOut() {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (token) await q("delete from admin_sessions where token_hash = $1", [sha(token)]);
  jar.delete(COOKIE);
}

export async function changePassword(current: string, next: string): Promise<string | null> {
  const u = await requireAdmin({ duringPasswordChange: true });
  if (!(await allow(`pw:${u.id}`, 10, 900))) return "Too many attempts. Wait 15 minutes and try again.";
  if (next.length < 10) return "Use at least 10 characters.";
  if (next.length > 200) return "Use 200 characters or fewer.";
  if (next.toUpperCase().includes(u.username)) return "Do not include your username.";
  if (new Set(next).size < 5) return "Use a less repetitive password.";
  const [row] = await q("select password_hash from admin_users where id = $1", [u.id]);
  if (!(await verifyPassword(current, row.password_hash))) return "Your current password is incorrect.";
  if (current === next) return "Choose a password you have not used before.";
  await q("update admin_users set password_hash = $1, must_change_password = false where id = $2", [await hashPassword(next), u.id]);
  await q("delete from admin_sessions where user_id = $1", [u.id]);
  await startSession(u.id);
  return null;
}
