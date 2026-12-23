import "server-only";
import path from "node:path";
import { SCHEMA, LOCKDOWN } from "./schema";
import { databaseUrl, showcase } from "./site";

export type Query = <T = Record<string, any>>(text: string, params?: unknown[]) => Promise<T[]>;
type Driver = { q: Query; tx: <T>(fn: (q: Query) => Promise<T>) => Promise<T>; exec: (sql: string) => Promise<void>; close: () => Promise<void> };

const store = globalThis as unknown as { __gensibleDb?: Promise<Driver> };

export const usingHostedDb = () => Boolean(databaseUrl());

async function connectPostgres(url: string): Promise<Driver> {
  const { Pool } = await import("pg");
  const u = new URL(url);
  for (const k of ["sslmode", "supa"]) u.searchParams.delete(k);
  const local = ["localhost", "127.0.0.1"].includes(u.hostname);
  const ca = process.env.DATABASE_SSL_CA?.replace(/\\n/g, "\n");
  const pool = new Pool({
    connectionString: u.toString(),
    max: Number(process.env.DATABASE_POOL_MAX ?? 5),
    idleTimeoutMillis: 10_000,
    ssl: local ? false : ca ? { ca } : { rejectUnauthorized: false },
  });
  pool.on("error", (e) => console.error("[db] idle client error", e.message));
  return {
    q: async (text, params) => (await pool.query(text, params as any[])).rows as any,
    exec: async (sql) => void (await pool.query(sql)),
    close: () => pool.end(),
    tx: async (fn) => {
      const c = await pool.connect();
      try {
        await c.query("begin");
        const out = await fn(async (text, params) => (await c.query(text, params as any[])).rows as any);
        await c.query("commit");
        return out;
      } catch (e) {
        await c.query("rollback").catch(() => {});
        throw e;
      } finally {
        c.release();
      }
    },
  };
}

// A real Postgres engine embedded in the process. Local work is saved in .data/. The showcase keeps nothing.
async function connectEmbedded(): Promise<Driver> {
  const { PGlite } = await import("@electric-sql/pglite");
  const dir = showcase() ? "memory://" : process.env.PGLITE_DIR ?? path.join(process.cwd(), ".data", "pg");
  if (dir !== "memory://") (await import("node:fs")).mkdirSync(dir, { recursive: true });
  const db = new PGlite(dir);
  await db.waitReady;
  return {
    q: async (text, params) => (await db.query(text, params as any[])).rows as any,
    exec: async (sql) => void (await db.exec(sql)),
    close: () => db.close(),
    tx: (fn) => db.transaction((t) => fn(async (text, params) => (await t.query(text, params as any[])).rows as any)) as any,
  };
}

async function open(): Promise<Driver> {
  if (databaseUrl()) return connectPostgres(databaseUrl());
  const d = await connectEmbedded();
  await initialise(d);
  return d;
}

export async function initialise(d: Driver) {
  await d.exec(SCHEMA);
  await d.exec(LOCKDOWN);
  const { seed } = await import("./seed");
  return d.tx((q) => seed(q));
}

export function driver(): Promise<Driver> {
  store.__gensibleDb ??= open().catch((e) => {
    store.__gensibleDb = undefined;
    throw e;
  });
  return store.__gensibleDb;
}

export const q: Query = async (text, params) => (await driver()).q(text, params);
export const tx = async <T>(fn: (q: Query) => Promise<T>) => (await driver()).tx(fn);
