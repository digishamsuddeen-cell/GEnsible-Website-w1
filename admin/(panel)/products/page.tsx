import Link from "next/link";
import { deleteProductAction, publishAction } from "../../actions";
import { Page, td, th } from "@/components/admin/bits";
import { ActButton } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/auth";
import { q } from "@/lib/db";
import { money } from "@/lib/format";

export default async function Products({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  await requireAdmin();
  const term = String((await searchParams).q ?? "").trim().slice(0, 100);
  const rows = await q(
    `select p.*, c.name as category, (select url from product_images i where i.product_id = p.id order by sort, id limit 1) as image,
      coalesce((select sum(stock)::int from variants v where v.product_id = p.id), 0) as stock
     from products p left join categories c on c.id = p.category_id
     where ($1 = '' or p.name ilike '%' || $1 || '%' or exists (select 1 from variants v where v.product_id = p.id and v.sku ilike '%' || $1 || '%'))
     order by p.created_at desc, p.id desc`, [term.replace(/[\\%_]/g, "\\$&")]);
  return (
    <Page title="Products" actions={<Link href="/admin/products/new" className="btn min-h-11!">Add product</Link>}>
      <form className="mb-6 flex max-w-lg gap-2"><label className="flex-1"><span className="sr-only">Search products</span><input type="search" name="q" defaultValue={term} placeholder="Name or SKU" className="field h-11 min-h-0!" /></label><button className="btn min-h-11!">Search</button></form>
      {rows.length ? (
        <div className="overflow-x-auto"><table className="w-full">
          <thead><tr className="border-b border-ink">{["Product", "Category", "Price", "Stock", "Marked as", "Visibility", ""].map((h, i) => <th key={i} className={th}>{h}</th>)}</tr></thead>
          <tbody>{rows.map((p) => (
            <tr key={p.id} className="border-b border-line">
              <td className={td}><Link href={`/admin/products/${p.id}`} className="flex min-w-56 items-center gap-4">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {p.image ? <img src={p.image} alt="" loading="lazy" className="h-16 w-13 bg-plate object-cover" /> : <span className="h-16 w-13 bg-plate" />}<span className="link">{p.name}</span></Link></td>
              <td className={td}>{p.category ?? <span className="text-mute">None</span>}</td>
              <td className={`${td} tabular-nums`}>{money(p.sale_price ?? p.regular_price)}{p.sale_price && <s className="block text-sm text-mute">{money(p.regular_price)}</s>}</td>
              <td className={`${td} tabular-nums ${p.stock === 0 ? "text-[#b3261e]" : ""}`}>{p.stock}</td>
              <td className={`${td} text-sm`}>{[p.is_featured && "Featured", p.is_trending && "Trending", p.is_new && "New", p.is_limited && "Limited"].filter(Boolean).join(", ") || <span className="text-mute">Nothing</span>}</td>
              <td className={td}><span className="block">{p.published ? "Published" : "Hidden"}</span><ActButton act={publishAction.bind(null, p.id, !p.published)}>{p.published ? "Hide" : "Publish"}</ActButton></td>
              <td className={td}><ActButton act={deleteProductAction.bind(null, p.id)} confirm={{ title: "Delete this product?", text: `${p.name}, its images and its stock will be removed for good. Past orders keep their details. To take it off the shop for now, hide it instead.`, yes: "Delete product" }}>Delete</ActButton></td>
            </tr>))}</tbody>
        </table></div>
      ) : <p className="border-y border-line py-10">{term ? "No product matches that search." : "No products yet."}</p>}
    </Page>
  );
}
