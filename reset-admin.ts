// Replaces the admin password with a random temporary one and signs out every session.
import { randomBytes } from "node:crypto";
import { driver } from "../lib/db";
import { hashPassword } from "../lib/password";
try { process.loadEnvFile(".env.local"); } catch {}
const user = (process.argv[2] ?? process.env.ADMIN_INITIAL_USERNAME ?? "").trim().toUpperCase();
if (!user) throw new Error("Usage: npm run admin:reset -- USERNAME");
const temp = randomBytes(9).toString("base64url");
const d = await driver();
await d.q("insert into admin_users (username, password_hash, must_change_password) values ($1,$2,true) on conflict (username) do update set password_hash = excluded.password_hash, must_change_password = true", [user, await hashPassword(temp)]);
await d.q("delete from admin_sessions where user_id = (select id from admin_users where username = $1)", [user]);
console.log(`Temporary password for ${user}: ${temp}\nYou will be asked to change it at sign-in.`);
await d.close();
