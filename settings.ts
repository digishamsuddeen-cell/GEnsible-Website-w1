import "server-only";
import { cache } from "react";
import { q, type Query } from "./db";
import { DEFAULTS, type Settings } from "./settings-defaults";

export type { Settings };

export async function loadSettings(run: Query = q): Promise<Settings> {
  const rows = await run<{ key: keyof Settings; value: any }>("select key, value from settings");
  const out: any = structuredClone(DEFAULTS);
  for (const { key, value } of rows) if (key in out) out[key] = { ...out[key], ...value };
  return out;
}
export const getSettings = cache(() => loadSettings());

export async function saveSetting<K extends keyof Settings>(key: K, value: Settings[K], run: Query = q) {
  await run(
    "insert into settings (key, value) values ($1, $2::jsonb) on conflict (key) do update set value = excluded.value, updated_at = now()",
    [key, JSON.stringify(value)],
  );
}
