import { Page, td, th } from "@/components/admin/bits";
import { requireAdmin } from "@/lib/auth";
import { q } from "@/lib/db";
import { dateOnly } from "@/lib/format";
export default async function Subscribers() {
  await requireAdmin();
  const [rows, [{ n }]] = await Promise.all([q("select * from subscribers order by id desc limit 200"), q("select count(*)::int n from subscribers")]);
  return <Page title="Subscribers" actions={n > 0 && <a className="pill" href="/api/admin/export/subscribers">Export CSV</a>}>{n ? <><p className="mb-4 text-sm text-mute">{n} in total{n > 200 && ", newest 200 shown"}</p><table className="w-full max-w-3xl"><thead><tr className="border-b border-ink"><th className={th}>Email</th><th className={th}>List</th><th className={th}>Joined</th></tr></thead><tbody>{rows.map((s) => <tr key={s.id} className="border-b border-line"><td className={`${td} break-all`}>{s.email}</td><td className={td}>{s.topic}</td><td className={td}>{dateOnly(s.created_at)}</td></tr>)}</tbody></table></> : <p className="border-y border-line py-10">No sign-ups yet. They come from the newsletter form and from categories that are not released.</p>}</Page>;
}
