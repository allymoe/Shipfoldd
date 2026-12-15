import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getProductBySlug } from "@/lib/catalog";
import { pricing } from "@/lib/display";
import { FullscreenDemo } from "@/components/product/FullscreenDemo";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = await getProductBySlug((await params).slug);
  return p ? { title: `${p.name} live demo`, robots: { index: false }, alternates: { canonical: `/products/${p.slug}` } } : {};
}

export default async function PreviewPage({ params }: Props) {
  const p = await getProductBySlug((await params).slug);
  if (!p || !p.previewUrl) notFound();
  const { tag } = await pricing();
  return <FullscreenDemo name={p.name} slug={p.slug} id={p.id} previewUrl={p.previewUrl} price={tag(p.priceUsd, p.compareAtUsd, p.priceKesOverride).price} />;
}
