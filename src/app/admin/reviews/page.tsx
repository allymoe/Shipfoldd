import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { formatDate } from "@/lib/text";
import { setReviewHidden } from "@/app/actions/admin";
import { PageHead, Table } from "@/components/admin/parts";
import { ActionButton } from "@/components/admin/ui";

export const metadata = { title: "Reviews" };

export default async function Reviews() {
  const rows = await db.select({ r: schema.reviews, product: schema.products.name, pid: schema.products.id, email: schema.users.email })
    .from(schema.reviews).innerJoin(schema.products, eq(schema.products.id, schema.reviews.productId)).innerJoin(schema.users, eq(schema.users.id, schema.reviews.userId))
    .orderBy(desc(schema.reviews.createdAt)).limit(300);
  return (
    <>
      <PageHead title="Reviews" sub="Only verified owners can review. Hide anything abusive or off-topic." />
      <Table head={["Product", "Rating", "Review", "Customer", "Date", ""]} empty="No reviews yet.">
        {rows.map(({ r, product, pid, email }) => (
          <tr key={r.id} className={r.hidden ? "opacity-50" : ""}>
            <td><Link href={`/admin/products/${pid}`} className="hover:underline">{product}</Link></td><td>{"★".repeat(r.rating)}</td>
            <td className="max-w-md">{r.body || <span className="text-ink-3">—</span>}</td><td className="text-ink-2">{email}</td><td className="text-ink-2">{formatDate(r.createdAt)}</td>
            <td><ActionButton onClick={setReviewHidden.bind(null, r.id, !r.hidden)}>{r.hidden ? "Show" : "Hide"}</ActionButton></td>
          </tr>
        ))}
      </Table>
    </>
  );
}
