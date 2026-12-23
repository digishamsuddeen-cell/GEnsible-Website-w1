import assert from "node:assert/strict";
import { createHmac, randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { createServer } from "node:http";
import { after, before, test } from "node:test";
import vm from "node:vm";

process.env.PGLITE_DIR = "memory://";
process.env.ADMIN_INITIAL_USERNAME = "tester";
process.env.ADMIN_INITIAL_PASSWORD = "first-password";
delete process.env.DATABASE_URL;

// ---- The real Apps Script file, run against a fake spreadsheet -------------
const grid: any[][] = [];
let sheetDown = false;
const sheet = {
  getLastRow: () => grid.length, setFrozenRows() {},
  getRange: (r: number, c: number, rows = 1, cols = 1) => {
    const range = {
      setValues: (v: any[][]) => { v.forEach((row, i) => { grid[r - 1 + i] = row.map((x) => (typeof x === "string" && x.startsWith("'") ? x.slice(1) : x)); }); return range; },
      setNumberFormats: () => range, setFontWeight: () => range,
      getValues: () => grid.slice(r - 1, r - 1 + rows).map((row) => row.slice(c - 1, c - 1 + cols)),
    };
    return range;
  },
};
const gs: any = vm.createContext({
  LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) },
  PropertiesService: { getScriptProperties: () => ({ getProperty: () => "sheet-secret" }) },
  SpreadsheetApp: { getActiveSpreadsheet: () => ({ getSheetByName: () => sheet, insertSheet: () => sheet }), flush() {} },
  ContentService: { createTextOutput: (t: string) => ({ setMimeType: () => t }), MimeType: { JSON: "json" } },
});
vm.runInContext(readFileSync("integrations/google-apps-script.gs", "utf8"), gs);

let gatewayPayments: any[] = [];
const server = createServer((req, res) => {
  let body = "";
  req.on("data", (d) => (body += d)).on("end", () => {
    if (req.url === "/sheet") {
      if (sheetDown) { res.statusCode = 500; return res.end("<html>error</html>"); }
      return res.end(gs.doPost({ postData: { contents: body } }));
    }
    if (req.url === "/rzp/orders") { const b = JSON.parse(body); return res.end(JSON.stringify({ id: `order_${b.receipt}`, amount: b.amount })); }
    if (req.url?.endsWith("/payments")) return res.end(JSON.stringify({ items: gatewayPayments }));
    res.statusCode = 404; res.end("{}");
  });
});
let O: typeof import("../lib/orders"), S: typeof import("../lib/sheets"), D: typeof import("../lib/db"), R: typeof import("../lib/razorpay"), C: typeof import("../lib/catalog"), ST: typeof import("../lib/settings");
before(async () => {
  await new Promise<void>((r) => server.listen(0, "127.0.0.1", r));
  const base = `http://127.0.0.1:${(server.address() as any).port}`;
  Object.assign(process.env, { GOOGLE_SHEETS_WEBHOOK_URL: `${base}/sheet`, GOOGLE_SHEETS_SECRET: "sheet-secret", RAZORPAY_API_URL: `${base}/rzp`, RAZORPAY_KEY_ID: "rzp_test_x", RAZORPAY_KEY_SECRET: "key-secret", RAZORPAY_WEBHOOK_SECRET: "hook-secret" });
  [O, S, D, R, C, ST] = await Promise.all([import("../lib/orders"), import("../lib/sheets"), import("../lib/db"), import("../lib/razorpay"), import("../lib/catalog"), import("../lib/settings")]);
});
after(async () => { server.close(); await (await D.driver()).close(); });

const variant = async (sku: string) => (await D.q("select * from variants where sku = $1", [sku]))[0];
async function input(items: { variantId: number; qty: number }[], over: any = {}) {
  const total = (await O.quote(items, over.code)).total;
  return O.CheckoutSchema.parse({ items, expectedTotal: total, idempotencyKey: randomUUID(), method: "cod", name: "Test Buyer", phone: "+91 98765 43210", email: "Buyer@Example.com", address: "12 Harbour Road, Bunder", city: "Mangaluru", state: "Karnataka", pin: "575001", ...over });
}

test("catalogue filters and search", async () => {
  assert.equal((await C.listProducts()).total, 4);
  assert.equal((await C.listProducts({ q: "navy raglan" })).items[0].slug, "dakke-raglan-tee");
  assert.equal((await C.listProducts({ category: "hoodies" })).total, 0);
  assert.equal((await C.listProducts({ tag: "limited" })).total, 1);
  assert.equal((await C.listProducts({ q: "100%" })).total, 0);
  const asc = (await C.listProducts({ sort: "price-asc" })).items.map((p) => p.price);
  assert.deepEqual(asc, [...asc].sort((a, b) => a - b));
});

test("quote uses database prices, shipping threshold and codes", async () => {
  const v = await variant("GS-NAM-BUR-M");
  const one = await O.quote([{ variantId: v.id, qty: 1 }]);
  assert.deepEqual([one.subtotal, one.shipping, one.total], [1199, 79, 1278]);
  assert.equal((await O.quote([{ variantId: v.id, qty: 2 }])).shipping, 0);
  await D.q("insert into discount_codes (code, kind, amount, max_uses) values ('TEN','percent',10,1)");
  const d = await O.quote([{ variantId: v.id, qty: 1 }], "ten");
  assert.deepEqual([d.discount, d.code], [120, "TEN"]);
  assert.match((await O.quote([{ variantId: v.id, qty: 1 }], "NOPE")).codeError!, /not valid/);
});

test("COD order takes stock once, even when submitted twice", async () => {
  const v = await variant("GS-NAM-BUR-M");
  const i = await input([{ variantId: v.id, qty: 2 }]);
  const [a, b] = await Promise.all([O.placeOrder(i), O.placeOrder(i).catch(() => O.placeOrder(i))]);
  assert.equal(a.id, b.id);
  assert.match(a.id, /^GENSIBLE-\d{6}-[2-9A-Z]{5}$/);
  assert.equal((await variant("GS-NAM-BUR-M")).stock, v.stock - 2);
});

test("a tampered total is refused and nothing is saved", async () => {
  const v = await variant("GS-BAR-UMB-L");
  const n = (await D.q("select count(*)::int n from orders"))[0].n;
  await assert.rejects(O.placeOrder(await input([{ variantId: v.id, qty: 1 }], { expectedTotal: 1 })), /Prices were updated/);
  assert.equal((await D.q("select count(*)::int n from orders"))[0].n, n);
  assert.equal((await variant("GS-BAR-UMB-L")).stock, v.stock);
});

test("the last unit sells once", async () => {
  const v = await variant("GS-VES-BLK-S");
  await D.q("update variants set stock = 1 where id = $1", [v.id]);
  const orders = await Promise.allSettled([O.placeOrder(await input([{ variantId: v.id, qty: 1 }])), O.placeOrder(await input([{ variantId: v.id, qty: 1 }]))]);
  assert.equal(orders.filter((o) => o.status === "fulfilled").length, 1);
  assert.equal((await variant("GS-VES-BLK-S")).stock, 0);
});

test("a single-use code works once", async () => {
  const v = await variant("GS-NAM-CRM-M");
  await O.placeOrder(await input([{ variantId: v.id, qty: 1 }], { code: "TEN" }));
  assert.match((await O.quote([{ variantId: v.id, qty: 1 }], "TEN")).codeError!, /fully used/);
});

test("bad customer details are rejected", () => {
  const r = O.CheckoutSchema.safeParse({ items: [{ variantId: 1, qty: 1 }], expectedTotal: 1, idempotencyKey: randomUUID(), method: "cod", name: "A", phone: "12345", email: "x", address: "a", city: "", state: "Narnia", pin: "01234" });
  assert.equal(r.success, false);
  assert.equal(new Set(r.error!.issues.map((i) => i.path[0])).size, 7);
});

test("orders reach the sheet once per item, retry after failure, and update in place", async () => {
  const a = await variant("GS-DAK-NVY-M"), b = await variant("GS-DAK-SND-L");
  sheetDown = true;
  const o = await O.placeOrder(await input([{ variantId: a.id, qty: 1 }, { variantId: b.id, qty: 2 }], { name: "=HYPERLINK(1)" }));
  assert.equal(await S.syncOrder(o.id), false);
  const [failed] = await D.q("select * from orders where id = $1", [o.id]);
  assert.equal(S.syncState(failed), "Failed");
  assert.ok(new Date(failed.sheet_next_at) > new Date());
  sheetDown = false;
  await S.retryDue(50, true);
  await D.q("update orders set synced_rev = 0 where id = $1", [o.id]);
  await S.syncOrder(o.id);
  const mine = () => grid.filter((r) => r[0] === o.id);
  assert.equal(grid[0].length, 20);
  assert.equal(mine().length, 2);
  assert.equal(mine()[0][2], "=HYPERLINK(1)");
  assert.equal(mine().reduce((n, r) => n + Number(r[12] || 0), 0), o.total);
  await O.updateOrder(o.id, { status: "Delivered", courier: "DTDC", tracking_number: "T1", tracking_url: "", internal_note: "" });
  await S.syncOrder(o.id);
  assert.deepEqual(mine().map((r) => [r[18], r[19]]), [["Paid", "Delivered"], ["Paid", "Delivered"]]);
  assert.equal((await D.q("select count(*)::int n from orders where placed_at is not null and synced_rev < rev"))[0].n, 0);
  assert.equal(JSON.parse(gs.doPost({ postData: { contents: JSON.stringify({ secret: "wrong", rows: [{}] }) } })).ok, false);
});

test("cancelling returns stock and reopening takes it again", async () => {
  const v = await variant("GS-BAR-IND-M"), ch = { courier: "", tracking_number: "", tracking_url: "", internal_note: "" };
  const o = await O.placeOrder(await input([{ variantId: v.id, qty: 3 }]));
  const stock = async () => (await variant("GS-BAR-IND-M")).stock;
  await O.updateOrder(o.id, { status: "Cancelled", ...ch }); assert.equal(await stock(), v.stock);
  await O.updateOrder(o.id, { status: "Cancelled", ...ch }); assert.equal(await stock(), v.stock);
  await O.updateOrder(o.id, { status: "Confirmed", ...ch }); assert.equal(await stock(), v.stock - 3);
});

test("online orders are placed only after a verified payment", async () => {
  const v = await variant("GS-VES-BON-M");
  const o = await O.placeOrder(await input([{ variantId: v.id, qty: 1 }], { method: "razorpay" }));
  assert.equal(o.placed, false);
  assert.equal(await S.syncOrder(o.id), false);
  const sig = createHmac("sha256", "key-secret").update(`${o.gatewayOrderId}|pay_1`).digest("hex");
  assert.equal(R.checkoutSignatureOk(o.gatewayOrderId!, "pay_1", sig), true);
  assert.equal(R.checkoutSignatureOk(o.gatewayOrderId!, "pay_2", sig), false);
  assert.equal((await O.confirmPayment(o.gatewayOrderId!, "pay_1"))!.fresh, true);
  assert.equal((await O.confirmPayment(o.gatewayOrderId!, "pay_1"))!.fresh, false);
  assert.equal((await variant("GS-VES-BON-M")).stock, v.stock - 1);
});

test("abandoned payments free their stock; late payments are still honoured", async () => {
  const v = await variant("GS-VES-BON-L");
  const start = async () => { const o = await O.placeOrder(await input([{ variantId: v.id, qty: 1 }], { method: "razorpay" })); await D.q("update orders set created_at = now() - interval '2 hours' where id = $1", [o.id]); return o; };
  const a = await start();
  await O.releaseExpired();
  assert.equal((await variant("GS-VES-BON-L")).stock, v.stock);
  await O.confirmPayment(a.gatewayOrderId!, "pay_late");
  assert.equal((await variant("GS-VES-BON-L")).stock, v.stock - 1);
  const b = await start();
  gatewayPayments = [{ id: "pay_closed_tab", status: "captured" }];
  await O.releaseExpired();
  assert.equal((await D.q("select payment_status from orders where id = $1", [b.id]))[0].payment_status, "Paid");
});

test("admin password is hashed and must be changed", async () => {
  const [u] = await D.q("select * from admin_users");
  const P = await import("../lib/password");
  assert.equal(u.username, "TESTER"); assert.equal(u.must_change_password, true);
  assert.ok(!u.password_hash.includes("first-password"));
  assert.equal(await P.verifyPassword("first-password", u.password_hash), true);
  assert.equal(await P.verifyPassword("First-password", u.password_hash), false);
});

test("admin product save: stock changes are applied as differences, rules enforced", async () => {
  const A = await import("../lib/admin-save");
  const size = (over = {}) => ({ id: null, size: "M", sku: "", stock: 5, was: null, ...over });
  const base: any = { id: null, name: "Test Hoodie", slug: "", description: "", details: "", categoryId: null, gender: "men", regular: 2000, sale: 1500, isFeatured: false, isTrending: false, isNew: false, isLimited: false, published: true, colors: [{ key: "a", id: null, name: "Ash", hex: "#cccccc", sizes: [size()] }], images: [{ url: "/seed/barsa-umber-studio-front.webp", alt: "", colorKey: "a" }] };
  const id = await A.saveProduct(base);
  assert.equal((await C.listProducts({ q: "hoodie" })).total, 1);
  const p = (await C.getProduct("test-hoodie"))!, v = p.variants[0];
  await O.placeOrder(await input([{ variantId: v.id, qty: 2 }]));
  // The admin opened the page when stock was 5 and raises it to 8: 3 units were added, 2 were sold.
  await A.saveProduct({ ...base, id, colors: [{ ...base.colors[0], id: p.colors[0].id, sizes: [size({ id: v.id, sku: v.sku, stock: 8, was: 5 })] }] });
  assert.equal((await variant(v.sku)).stock, 6);
  await assert.rejects(A.saveProduct({ ...base, sale: 2500 }), /lower than the regular/);
  await assert.rejects(A.saveProduct({ ...base, images: [] }), /image before publishing/);
  await assert.rejects(A.saveProduct({ ...base, images: [{ url: "https://evil.example/x.png", alt: "", colorKey: null }] }), /Upload the image/);
  await assert.rejects(A.saveProduct({ ...base, colors: [{ ...base.colors[0], sizes: [size({ sku: "GS-NAM-BUR-M" })] }] }), /already belongs/);
  assert.equal((await C.listProducts({ q: "hoodie" })).total, 1);
  await A.saveProduct({ ...base, id, published: false, colors: [{ ...base.colors[0], id: p.colors[0].id, sizes: [size({ id: v.id, sku: v.sku, stock: 6, was: 6 })] }] });
  assert.equal((await C.listProducts({ q: "hoodie" })).total, 0);
});
