import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { CatalogView, filtersFrom } from "@/components/catalog/CatalogView";
import { catColor } from "@/lib/ui";

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

const getCat = (slug: string) => db.query.categories.findFirst({ where: eq(schema.categories.slug, slug) });

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const c = await getCat((await params).slug);
  return c ? { title: c.name, description: c.description || undefined, alternates: { canonical: `/categories/${c.slug}` } } : {};
}

export default async function CategoryPage({ params, searchParams }: Props) {
  const c = await getCat((await params).slug);
  if (!c) notFound();
  return <Suspense><CatalogView basePath={`/categories/${c.slug}`} filters={filtersFrom(await searchParams, { category: c.slug })} title={c.name} intro={c.description} accent={catColor(c.slug)} /></Suspense>;
}
