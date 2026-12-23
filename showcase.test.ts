import assert from "node:assert/strict";
import { test } from "node:test";

// A Vercel deployment with no database connected yet.
process.env.VERCEL = "1";
process.env.ADMIN_INITIAL_USERNAME = "tester";
process.env.ADMIN_INITIAL_PASSWORD = "first-password";
for (const k of ["DATABASE_URL", "POSTGRES_URL", "SITE_URL", "PGLITE_DIR"]) delete process.env[k];

const post = (path: string, body: unknown) => new Request(`http://shop.test${path}`, { method: "POST", headers: { origin: "http://shop.test", host: "shop.test" }, body: JSON.stringify(body) });

test("without a database the shop can be browsed, but orders, sign-ups and admin stay closed", async () => {
  const { q, driver } = await import("../lib/db"), { listProducts } = await import("../lib/catalog"), { quote } = await import("../lib/orders");
  assert.equal((await listProducts({ limit: 20 })).items.length, 4);
  const [v] = await q("select id from variants order by id limit 1");
  assert.ok((await quote([{ variantId: v.id, qty: 1 }])).total > 0);

  const order = await (await import("../app/api/checkout/route")).POST(post("/api/checkout", { items: [{ variantId: v.id, qty: 1 }] }));
  assert.equal(order.status, 503);
  const join = await (await import("../app/api/subscribe/route")).POST(post("/api/subscribe", { email: "someone@example.com" }));
  assert.equal(join.status, 503);
  for (const t of ["orders", "subscribers", "admin_users"]) assert.equal((await q(`select 1 from ${t}`)).length, 0, `${t} must stay empty`);
  await (await driver()).close();
});

test("the public address and database fall back to what Vercel provides", async () => {
  const { siteUrl, showcase } = await import("../lib/site");
  process.env.VERCEL_PROJECT_PRODUCTION_URL = "gensible.vercel.app";
  assert.equal(siteUrl(), "https://gensible.vercel.app");
  process.env.SITE_URL = "https://shop.example/";
  assert.equal(siteUrl(), "https://shop.example");
  process.env.POSTGRES_URL = "postgres://localhost/x";
  assert.equal(showcase(), false);
  delete process.env.POSTGRES_URL;
});
