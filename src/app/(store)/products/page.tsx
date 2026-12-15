import type { Metadata } from "next";
import { Suspense } from "react";
import { CatalogView, filtersFrom } from "@/components/catalog/CatalogView";

const TITLES: Record<string, [string, string]> = {
  template: ["Templates", "Complete websites and dashboards, ready to make your own."],
  component: ["Components", "Buttons, forms, cards and interactions you can drop into any page."],
  app: ["App templates", "Full application front-ends for web and mobile."],
};

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const sp = await searchParams;
  const t = TITLES[String(sp.type)]?.[0] ?? "All products";
  return { title: sp.q ? `Search: ${sp.q}` : t, alternates: { canonical: sp.type ? `/products?type=${sp.type}` : "/products" }, robots: sp.q ? { index: false } : undefined };
}

export default async function ProductsPage({ searchParams }: Props) {
  const sp = await searchParams;
  const [title, intro] = TITLES[String(sp.type)] ?? ["Everything", "Templates, components and apps — every one with a live demo."];
  return <Suspense><CatalogView basePath="/products" filters={filtersFrom(sp)} title={sp.q ? `Results for “${sp.q}”` : title} intro={sp.q ? undefined : intro} /></Suspense>;
}
