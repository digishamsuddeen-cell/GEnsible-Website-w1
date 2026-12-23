"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { z } from "zod";
import { SaveError, saveProduct, SettingInput } from "@/lib/admin-save";
import { changePassword, requireAdmin, signIn, signOut } from "@/lib/auth";
import { q } from "@/lib/db";
import { slugify, type OrderStatus } from "@/lib/format";
import { markRefunded, OrderError, updateOrder } from "@/lib/orders";
import { saveSetting, type Settings } from "@/lib/settings";
import { retryDue, syncOrder } from "@/lib/sheets";

export type Result = { ok: boolean; message: string; id?: number } | null;
const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const refresh = () => revalidatePath("/", "layout");
const int = (v: string) => (/^\d+$/.test(v) ? Number(v) : NaN);

/** Every admin action goes through here: it checks the session first and never leaks raw errors. */
async function run(fn: () => Promise<Result>): Promise<Result> {
  await requireAdmin();
  try { const r = await fn(); refresh(); return r; } catch (e) {
    if (e instanceof SaveError || e instanceof OrderError) return { ok: false, message: e.message };
    console.error("[admin]", e);
    return { ok: false, message: "That could not be saved. Please try again." };
  }
}

export async function loginAction(_: Result, f: FormData): Promise<Result> {
  const error = await signIn(str(f, "username").slice(0, 60), String(f.get("password") ?? "").slice(0, 200));
  if (error) return { ok: false, message: error };
  redirect("/admin");
}
export async function logoutAction() { await signOut(); redirect("/admin/login"); }
export async function passwordAction(_: Result, f: FormData): Promise<Result> {
  const next = String(f.get("next") ?? "");
  if (next !== String(f.get("confirm") ?? "")) return { ok: false, message: "The new passwords do not match." };
  const error = await changePassword(String(f.get("current") ?? "").slice(0, 200), next);
  if (error) return { ok: false, message: error };
  redirect("/admin");
}

export async function saveProductAction(payload: unknown) { return run(async () => ({ ok: true, message: "Saved. The shop is up to date.", id: await saveProduct(payload) })); }
export async function deleteProductAction(id: number) { return run(async () => { await q("delete from products where id = $1", [Number(id)]); return { ok: true, message: "Product deleted." }; }); }
export async function publishAction(id: number, on: boolean) {
  return run(async () => {
    if (on && !(await q("select 1 from product_images i join variants v on v.product_id = i.product_id where i.product_id = $1 limit 1", [Number(id)])).length) return { ok: false, message: "Add an image and a size before publishing." };
    await q("update products set published = $2, updated_at = now() where id = $1", [Number(id), Boolean(on)]);
    return { ok: true, message: on ? "Published." : "Hidden from the shop." };
  });
}

export async function saveCategoryAction(_: Result, f: FormData) {
  return run(async () => {
    const id = int(str(f, "id")), name = str(f, "name").slice(0, 60), slug = slugify(str(f, "slug") || name), sort = int(str(f, "sort")) || 0;
    if (!name || !slug) return { ok: false, message: "Enter a category name." };
    if ((await q("select 1 from categories where slug = $1 and id <> $2", [slug, id || 0])).length) return { ok: false, message: "Another category already uses that web address." };
    const v = [name, slug, str(f, "description").slice(0, 300), sort, f.get("visible") === "on"];
    if (id) await q("update categories set name=$1, slug=$2, description=$3, sort=$4, visible=$5 where id=$6", [...v, id]);
    else await q("insert into categories (name, slug, description, sort, visible) values ($1,$2,$3,$4,$5)", v);
    return { ok: true, message: id ? "Category saved." : "Category added." };
  });
}
export async function deleteCategoryAction(id: number) {
  return run(async () => {
    const [{ n }] = await q("select count(*)::int n from products where category_id = $1", [Number(id)]);
    if (n) return { ok: false, message: `Move its ${n} product${n === 1 ? "" : "s"} to another category first.` };
    await q("delete from categories where id = $1", [Number(id)]);
    return { ok: true, message: "Category deleted." };
  });
}

export async function saveDiscountAction(_: Result, f: FormData) {
  return run(async () => {
    const code = str(f, "code").toUpperCase(), kind = str(f, "kind"), amount = int(str(f, "amount")), min = str(f, "min") ? int(str(f, "min")) : 0, max = str(f, "max") ? int(str(f, "max")) : null, ends = str(f, "ends");
    if (!/^[A-Z0-9_-]{3,30}$/.test(code)) return { ok: false, message: "Use 3 to 30 letters and numbers for the code." };
    if (!["percent", "fixed"].includes(kind) || !(amount >= 1) || (kind === "percent" && amount > 100)) return { ok: false, message: kind === "percent" ? "Enter a percentage from 1 to 100." : "Enter the amount in whole rupees." };
    if (Number.isNaN(min) || Number.isNaN(max)) return { ok: false, message: "Use whole numbers for the limits." };
    if (ends && !z.iso.date().safeParse(ends).success) return { ok: false, message: "Choose a valid end date." };
    if ((await q("select 1 from discount_codes where code = $1", [code])).length) return { ok: false, message: "That code already exists." };
    await q("insert into discount_codes (code, kind, amount, min_subtotal, max_uses, expires_at) values ($1,$2,$3,$4,$5, case when $6::text <> '' then ($6::text::date + 1)::timestamp at time zone 'Asia/Kolkata' end)", [code, kind, amount, min, max, ends]);
    return { ok: true, message: `${code} is live.` };
  });
}
export async function toggleDiscountAction(id: number, on: boolean) { return run(async () => { await q("update discount_codes set active = $2 where id = $1", [Number(id), Boolean(on)]); return { ok: true, message: on ? "Code switched on." : "Code switched off." }; }); }
export async function deleteDiscountAction(id: number) { return run(async () => { await q("delete from discount_codes where id = $1", [Number(id)]); return { ok: true, message: "Code deleted." }; }); }

export async function saveSettingAction(key: string, value: unknown) {
  return run(async () => {
    if (!Object.hasOwn(SettingInput, key)) return { ok: false, message: "Unknown section." };
    const r = SettingInput[key as keyof Settings].safeParse(value);
    if (!r.success) return { ok: false, message: r.error.issues[0].message };
    await saveSetting(key as keyof Settings, r.data as any);
    return { ok: true, message: "Saved. The website is up to date." };
  });
}

export async function updateOrderAction(_: Result, f: FormData) {
  return run(async () => {
    const id = str(f, "id"), url = str(f, "tracking_url").slice(0, 500);
    if (url && !/^https:\/\//.test(url)) return { ok: false, message: "The tracking link must start with https://" };
    await updateOrder(id, { status: str(f, "status") as OrderStatus, courier: str(f, "courier").slice(0, 80), tracking_number: str(f, "tracking_number").slice(0, 80), tracking_url: url, internal_note: str(f, "internal_note").slice(0, 2000) });
    after(() => syncOrder(id));
    return { ok: true, message: "Order updated." };
  });
}
export async function refundedAction(id: string) { return run(async () => { await markRefunded(String(id)); after(() => syncOrder(String(id))); return { ok: true, message: "Marked as refunded." }; }); }
export async function syncAction(id?: string) {
  return run(async () => {
    if (id) return (await syncOrder(String(id))) ? { ok: true, message: "Sent to Google Sheets." } : { ok: false, message: "Google Sheets did not accept it. The reason is shown on the Google Sheets page." };
    const r = await retryDue(100, true);
    return { ok: !r.failed, message: r.sent + r.failed === 0 ? "Everything is already in the sheet." : `${r.sent} sent${r.failed ? `, ${r.failed} failed` : ""}.` };
  });
}
