import { driver, initialise, usingHostedDb } from "../lib/db";
try { process.loadEnvFile(".env.local"); } catch {}
// Vercel runs this before each build. With no database yet, the site is built as a showcase.
if (process.argv.includes("--deploy") && !usingHostedDb()) { console.log("No DATABASE_URL: building the showcase. Ordering and admin stay closed."); process.exit(0); }
const d = await driver();
const log = usingHostedDb() ? await initialise(d) : ["Local database ready in .data/ (stop `npm run dev` before running scripts)."];
console.log([`Database: ${usingHostedDb() ? "hosted Postgres" : "embedded (local development)"}`, "Tables and row level security are in place.", ...log].join("\n"));
await d.close();
