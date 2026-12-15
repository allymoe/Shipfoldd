import Link from "next/link";
import { notFound } from "next/navigation";
import { asc, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { saveCollection, deleteCollection } from "@/app/actions/admin";
import { PageHead, Panel } from "@/components/admin/parts";
import { CollectionForm } from "@/components/admin/CollectionForm";
import { ConfirmButton } from "@/components/admin/ui";

export default async function EditCollection({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const c = await db.query.collections.findFirst({ where: eq(schema.collections.id, id) });
  if (!c) notFound();
  const [products, members] = await Promise.all([
    db.select({ id: schema.products.id, name: schema.products.name, priceUsd: schema.products.priceUsd, status: schema.products.status }).from(schema.products).orderBy(asc(schema.products.name)),
    db.query.collectionProducts.findMany({ where: eq(schema.collectionProducts.collectionId, id), orderBy: asc(schema.collectionProducts.sortOrder) }),
  ]);
  return (
    <>
      <PageHead title={c.name} actions={<><Link href={`/collections/${c.slug}`} target="_blank" className="btn btn-ghost btn-sm">View in store</Link><ConfirmButton onConfirm={deleteCollection.bind(null, c.id)} confirmLabel="Delete collection?">Delete</ConfirmButton></>} />
      <Panel><CollectionForm action={saveCollection.bind(null, c.id)} c={c} products={products} selected={members.map((m) => m.productId)} /></Panel>
    </>
  );
}
