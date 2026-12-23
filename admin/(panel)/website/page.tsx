import Link from "next/link";
import { Page } from "@/components/admin/bits";
import { SettingsForm } from "@/components/admin/settings-form";
import { requireAdmin } from "@/lib/auth";
import { getSettings } from "@/lib/settings";
import { SETTINGS_NAV } from "@/lib/settings-nav";
export default async function Website({ searchParams }: { searchParams: Promise<{ s?: string }> }) {
  await requireAdmin();
  const want = (await searchParams).s, at = SETTINGS_NAV.find(([k]) => k === want)?.[0] ?? "hero", s = await getSettings();
  return <Page title="Website"><nav aria-label="Website sections" className="mb-10 flex flex-wrap gap-2">{SETTINGS_NAV.map(([k, n]) => <Link key={k} href={`/admin/website?s=${k}`} aria-current={k === at ? "true" : undefined} className="pill">{n}</Link>)}</nav><SettingsForm key={at} section={at} initial={s[at]} /></Page>;
}
