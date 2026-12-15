import { asc } from "drizzle-orm";
import { db, schema } from "@/db";
import { saveProduct } from "@/app/actions/admin";
import { PageHead, Panel } from "@/components/admin/parts";
import { ProductForm } from "@/components/admin/ProductForm";

export const metadata = { title: "New product" };

export default async function NewProduct() {
  const categories = await db.query.categories.findMany({ orderBy: asc(schema.categories.sortOrder) });
  return (
    <>
      <PageHead title="New product" sub="Save it first — then you can upload screenshots, the ZIP and a live demo." />
      <Panel><ProductForm action={saveProduct.bind(null, null)} categories={categories} /></Panel>
    </>
  );
}
