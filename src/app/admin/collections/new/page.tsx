import { asc } from "drizzle-orm";
import { db, schema } from "@/db";
import { saveCollection } from "@/app/actions/admin";
import { PageHead, Panel } from "@/components/admin/parts";
import { CollectionForm } from "@/components/admin/CollectionForm";

export default async function NewCollection() {
  const products = await db.select({ id: schema.products.id, name: schema.products.name, priceUsd: schema.products.priceUsd, status: schema.products.status }).from(schema.products).orderBy(asc(schema.products.name));
  return (<><PageHead title="New collection" /><Panel><CollectionForm action={saveCollection.bind(null, null)} products={products} selected={[]} /></Panel></>);
}
