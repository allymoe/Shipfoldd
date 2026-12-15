import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { renderMarkdown } from "@/lib/markdown";
import { formatDate } from "@/lib/text";

const ALLOWED = ["license", "privacy", "terms", "about", "refunds"];
type Props = { params: Promise<{ page: string }> };
const load = async (slug: string) => (ALLOWED.includes(slug) ? db.query.pages.findFirst({ where: eq(schema.pages.slug, slug) }) : null);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = await load((await params).page);
  return p ? { title: p.title, alternates: { canonical: `/${p.slug}` } } : {};
}

export default async function ContentPage({ params }: Props) {
  const p = await load((await params).page);
  if (!p) notFound();
  return (
    <article className="mx-auto max-w-3xl px-4 pt-12 sm:px-6">
      <h1 className="font-display text-4xl font-bold sm:text-5xl">{p.title}</h1>
      <p className="mt-2 text-sm text-ink-3">Last updated {formatDate(p.updatedAt)}</p>
      <div className="prose-sf mt-8" dangerouslySetInnerHTML={{ __html: renderMarkdown(p.body) }} />
    </article>
  );
}
