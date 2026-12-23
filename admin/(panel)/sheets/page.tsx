import Link from "next/link";
import { syncAction } from "../../actions";
import { Page, Tag, td, th } from "@/components/admin/bits";
import { ActButton } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/auth";
import { q } from "@/lib/db";
import { dateTime } from "@/lib/format";
import { sheetsReady, syncState } from "@/lib/sheets";
export default async function Sheets() {
  await requireAdmin();
  const on = sheetsReady();
  const [[c], rows] = await Promise.all([q("select count(*) filter (where synced_rev >= rev)::int synced, count(*) filter (where synced_rev < rev and sheet_error is null)::int waiting, count(*) filter (where synced_rev < rev and sheet_error is not null)::int failed, max(sheet_synced_at) as last from orders where placed_at is not null"), q("select * from orders where placed_at is not null and synced_rev < rev order by placed_at desc limit 50")]);
  return <Page title="Google Sheets" actions={on && <ActButton className="btn min-h-11!" act={syncAction.bind(null, undefined)}>Send everything waiting</ActButton>}>
    {on ? <p className="mb-8 max-w-2xl">Connected. New orders and status changes are sent automatically, and anything that fails is retried. {c.last ? `Last sent ${dateTime(c.last)}.` : "Nothing has been sent yet."}</p>
      : <div className="mb-8 max-w-2xl bg-bone p-6"><p className="label mb-3 text-sm!">Not connected yet</p><p className="mb-3">Orders are safe in the database and will be sent once you connect. Follow “Google Sheets” in SETUP.md:</p><ol className="list-decimal space-y-1 pl-5"><li>Create a sheet and paste in the script from integrations/google-apps-script.gs.</li><li>Set a secret and deploy the script as a web app.</li><li>Add GOOGLE_SHEETS_WEBHOOK_URL and GOOGLE_SHEETS_SECRET on the server, then restart.</li></ol></div>}
    <dl className="mb-10 grid max-w-xl grid-cols-3 border-t border-l border-line">{[["Synced", c.synced], ["Waiting", c.waiting], ["Failed", c.failed]].map(([n, v]) => <div key={n} className="border-r border-b border-line p-5"><dt className="text-sm">{n}</dt><dd className="display mt-1 text-3xl">{v}</dd></div>)}</dl>
    {rows.length > 0 && <div className="overflow-x-auto"><table className="w-full"><thead><tr className="border-b border-ink">{["Order", "State", "Tries", "Problem", ""].map((h, i) => <th key={i} className={th}>{h}</th>)}</tr></thead><tbody>{rows.map((o) => <tr key={o.id} className="border-b border-line"><td className={td}><Link className="link whitespace-nowrap" href={`/admin/orders/${o.id}`}>{o.id}</Link></td><td className={td}><Tag>{syncState(o)}</Tag></td><td className={td}>{o.sheet_attempts}</td><td className={`${td} text-sm`}>{o.sheet_error ?? "None"}{on && o.sheet_error && <span className="block text-mute">Next try {dateTime(o.sheet_next_at)}</span>}</td><td className={td}>{on && <ActButton act={syncAction.bind(null, o.id)}>Send now</ActButton>}</td></tr>)}</tbody></table></div>}
  </Page>;
}
