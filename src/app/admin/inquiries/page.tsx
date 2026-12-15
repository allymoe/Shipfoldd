import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { formatDate } from "@/lib/text";
import { setInquiryStatus } from "@/app/actions/admin";
import { PageHead } from "@/components/admin/parts";
import { ActionButton } from "@/components/admin/ui";
import { StatusBadge } from "@/components/ui/StatusBadge";

export const metadata = { title: "Messages" };

export default async function Inquiries() {
  const rows = await db.select({ i: schema.inquiries, product: schema.products.name, slug: schema.products.slug })
    .from(schema.inquiries).leftJoin(schema.products, eq(schema.products.id, schema.inquiries.productId)).orderBy(desc(schema.inquiries.createdAt)).limit(200);
  return (
    <>
      <PageHead title="Messages" sub="Questions, ideas and problems sent from product pages and the FAQ." />
      <ul className="space-y-3">
        {rows.map(({ i, product, slug }) => (
          <li key={i.id} className="card p-5">
            <div className="flex flex-wrap items-center gap-2 text-sm">
              <StatusBadge status={i.status} /><span className="font-semibold capitalize">{i.kind}</span>
              {product && <>about <Link className="text-accent hover:underline" href={`/products/${slug}`}>{product}</Link></>}
              <span className="ml-auto text-ink-3">{formatDate(i.createdAt)}</span>
            </div>
            <p className="mt-3 whitespace-pre-wrap leading-relaxed">{i.message}</p>
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <a className="btn btn-ink btn-sm" href={`mailto:${i.email}?subject=${encodeURIComponent(`Re: your ${i.kind}${product ? ` about ${product}` : ""}`)}`}>Reply to {i.email}</a>
              {i.status !== "answered" && <ActionButton onClick={setInquiryStatus.bind(null, i.id, "answered")}>Mark answered</ActionButton>}
              {i.status !== "closed" && <ActionButton onClick={setInquiryStatus.bind(null, i.id, "closed")}>Close</ActionButton>}
              {i.status !== "open" && <ActionButton onClick={setInquiryStatus.bind(null, i.id, "open")}>Reopen</ActionButton>}
            </div>
          </li>
        ))}
        {!rows.length && <p className="text-ink-2">No messages yet.</p>}
      </ul>
    </>
  );
}
