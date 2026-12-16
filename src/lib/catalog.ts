import "server-only";
import { and, asc, desc, eq, gte, ilike, inArray, lte, or, sql, type SQL } from "drizzle-orm";
import { db, schema } from "@/db";
import { mediaUrl } from "./storage";

export type ProductCard = {
  id: string; slug: string; name: string; tagline: string; type: "template" | "component" | "app";
  priceUsd: number; compareAtUsd: number | null; priceKesOverride: number | null;
  categoryName: string | null; categorySlug: string | null; techStack: string[];
  image: string | null; video: string | null; salesCount: number; viewsCount: number;
  ratingAvg: number; ratingCount: number; hasPreview: boolean; previewUrl: string | null; publishedAt: Date | null; available: boolean;
};

const hasFile = sql<boolean>`exists (select 1 from product_versions pv where pv.product_id = ${schema.products.id})`;
const cover = sql<string | null>`(select storage_key from product_images pi where pi.product_id = ${schema.products.id} order by sort_order, created_at limit 1)`;

const cardFields = {
  id: schema.products.id, slug: schema.products.slug, name: schema.products.name, tagline: schema.products.tagline,
  type: schema.products.type, priceUsd: schema.products.priceUsd, compareAtUsd: schema.products.compareAtUsd,
  priceKesOverride: schema.products.priceKesOverride, categoryName: schema.categories.name, categorySlug: schema.categories.slug,
  techStack: schema.products.techStack, imageKey: cover, videoKey: schema.products.videoKey,
  salesCount: schema.products.salesCount, viewsCount: schema.products.viewsCount,
  ratingAvg: schema.products.ratingAvg, ratingCount: schema.products.ratingCount,
  demoUrl: schema.products.demoUrl, previewPrefix: schema.products.previewPrefix, previewEntry: schema.products.previewEntry, publishedAt: schema.products.publishedAt, available: hasFile,
};

type Row = { imageKey: string | null; videoKey: string | null; ratingAvg: string; demoUrl: string | null; previewPrefix: string | null; previewEntry: string } & Omit<ProductCard, "image" | "video" | "ratingAvg" | "hasPreview" | "previewUrl" | "available"> & { available: boolean };
const toCard = (r: Row): ProductCard => {
  const { imageKey, videoKey, demoUrl, previewPrefix, previewEntry, ...rest } = r;
  return { ...rest, ratingAvg: Number(r.ratingAvg), image: mediaUrl(imageKey), video: mediaUrl(videoKey), hasPreview: Boolean(demoUrl || previewPrefix), previewUrl: previewPrefix ? `/demo/${r.slug}/${previewEntry}` : demoUrl };
};

export type CatalogFilters = {
  q?: string; type?: string; category?: string; tech?: string; price?: "free" | "under25" | "25to75" | "over75";
  sort?: "popular" | "newest" | "price_asc" | "price_desc" | "rating"; page?: number; perPage?: number;
  collectionId?: string; ids?: string[]; featured?: boolean; excludeId?: string; availability?: "now" | "soon";
};

export async function listProducts(f: CatalogFilters = {}) {
  const where: SQL[] = [eq(schema.products.status, "published")];
  let rank: SQL | null = null;
  if (f.q?.trim()) {
    const q = f.q.trim().slice(0, 100);
    const tsq = sql`websearch_to_tsquery('english', ${q})`;
    where.push(or(sql`${schema.products.search} @@ ${tsq}`, ilike(schema.products.name, `%${q.replace(/[%_]/g, "")}%`),
      sql`${schema.products.techStack}::text ilike ${"%" + q.replace(/[%_"]/g, "") + "%"}`,
      sql`${schema.products.tags}::text ilike ${"%" + q.replace(/[%_"]/g, "") + "%"}`)!);
    rank = sql`ts_rank(${schema.products.search}, ${tsq})`;
  }
  if (f.type && ["template", "component", "app"].includes(f.type)) where.push(eq(schema.products.type, f.type as "template"));
  if (f.category) where.push(eq(schema.categories.slug, f.category));
  // several technologies may be chosen ("React,TypeScript"): a product must use all of them
  const techs = (f.tech ?? "").split(",").map((t) => t.trim()).filter(Boolean).slice(0, 6);
  if (techs.length) where.push(sql`${schema.products.techStack} @> ${JSON.stringify(techs)}::jsonb`);
  if (f.price === "free") where.push(eq(schema.products.priceUsd, 0));
  if (f.price === "under25") where.push(and(gte(schema.products.priceUsd, 1), lte(schema.products.priceUsd, 2499))!);
  if (f.price === "25to75") where.push(and(gte(schema.products.priceUsd, 2500), lte(schema.products.priceUsd, 7500))!);
  if (f.price === "over75") where.push(gte(schema.products.priceUsd, 7501));
  if (f.featured) where.push(eq(schema.products.featured, true));
  if (f.availability === "now") where.push(hasFile);
  if (f.availability === "soon") where.push(sql`not ${hasFile}`);
  if (f.ids) where.push(f.ids.length ? inArray(schema.products.id, f.ids) : sql`false`);
  if (f.excludeId) where.push(sql`${schema.products.id} <> ${f.excludeId}`);
  if (f.collectionId) where.push(sql`exists (select 1 from collection_products cp where cp.product_id = ${schema.products.id} and cp.collection_id = ${f.collectionId})`);

  const order: SQL[] = [];
  switch (f.sort) {
    case "newest": order.push(desc(schema.products.publishedAt)); break;
    case "price_asc": order.push(asc(schema.products.priceUsd)); break;
    case "price_desc": order.push(desc(schema.products.priceUsd)); break;
    case "rating": order.push(desc(schema.products.ratingAvg), desc(schema.products.ratingCount)); break;
    default:
      if (rank) order.push(desc(rank));
      order.push(desc(sql`${schema.products.salesCount} * 20 + ${schema.products.viewsCount}`));
  }
  order.push(desc(schema.products.createdAt));
  const perPage = Math.min(f.perPage ?? 24, 60);
  const base = db.select(cardFields).from(schema.products).leftJoin(schema.categories, eq(schema.categories.id, schema.products.categoryId)).where(and(...where));
  const [{ total }] = await db.select({ total: sql<number>`count(*)::int` }).from(schema.products).leftJoin(schema.categories, eq(schema.categories.id, schema.products.categoryId)).where(and(...where));
  // An out-of-range ?page= (old link, hand-edited URL) shows the last page rather than an empty grid.
  const pages = Math.max(1, Math.ceil(total / perPage));
  const page = Math.min(pages, Math.max(1, Math.floor(f.page ?? 1)));
  const rows = await base.orderBy(...order).limit(perPage).offset((page - 1) * perPage);
  return { items: (rows as Row[]).map(toCard), total, page, pages };
}

export async function getProductBySlug(slug: string, { includeDrafts = false } = {}) {
  const p = await db.query.products.findFirst({ where: eq(schema.products.slug, slug) });
  if (!p || (!includeDrafts && p.status !== "published")) return null;
  const [images, category, samples, versions, collections, reviews] = await Promise.all([
    db.query.productImages.findMany({ where: eq(schema.productImages.productId, p.id), orderBy: [asc(schema.productImages.sortOrder), asc(schema.productImages.createdAt)] }),
    p.categoryId ? db.query.categories.findFirst({ where: eq(schema.categories.id, p.categoryId) }) : null,
    db.query.productCodeSamples.findMany({ where: eq(schema.productCodeSamples.productId, p.id), orderBy: asc(schema.productCodeSamples.sortOrder) }),
    db.query.productVersions.findMany({ where: eq(schema.productVersions.productId, p.id), orderBy: desc(schema.productVersions.createdAt) }),
    db.select({ id: schema.collections.id, slug: schema.collections.slug, name: schema.collections.name, bundlePriceUsd: schema.collections.bundlePriceUsd })
      .from(schema.collectionProducts).innerJoin(schema.collections, eq(schema.collections.id, schema.collectionProducts.collectionId))
      .where(and(eq(schema.collectionProducts.productId, p.id), eq(schema.collections.published, true))),
    db.select({ id: schema.reviews.id, rating: schema.reviews.rating, body: schema.reviews.body, createdAt: schema.reviews.createdAt, name: schema.users.name })
      .from(schema.reviews).innerJoin(schema.users, eq(schema.users.id, schema.reviews.userId))
      .where(and(eq(schema.reviews.productId, p.id), eq(schema.reviews.hidden, false))).orderBy(desc(schema.reviews.createdAt)).limit(20),
  ]);
  return {
    ...p, ratingAvg: Number(p.ratingAvg), category: category ?? null,
    images: images.map((i) => ({ ...i, url: mediaUrl(i.storageKey)! })),
    video: mediaUrl(p.videoKey), poster: mediaUrl(p.posterKey),
    samples, versions, collections, reviews, available: versions.length > 0,
    previewUrl: p.previewPrefix ? `/demo/${p.slug}/${p.previewEntry}` : p.demoUrl,
  };
}
export type ProductDetail = NonNullable<Awaited<ReturnType<typeof getProductBySlug>>>;

export async function listCategories() {
  return db.select({
    id: schema.categories.id, slug: schema.categories.slug, name: schema.categories.name, description: schema.categories.description,
    count: sql<number>`(select count(*)::int from products p where p.category_id = "categories"."id" and p.status = 'published')`,
  }).from(schema.categories).orderBy(asc(schema.categories.sortOrder), asc(schema.categories.name));
}

/** For the home shelf: each category's count and the cover of its most popular product. */
export async function categoryCovers() {
  const rows = await db.execute<{ slug: string; name: string; description: string | null; count: number; key: string | null }>(sql`
    select c.slug, c.name, c.description,
      (select count(*)::int from products p where p.category_id = c.id and p.status = 'published') as count,
      (select pi.storage_key from products p join product_images pi on pi.product_id = p.id
        where p.category_id = c.id and p.status = 'published'
        order by p.sales_count desc, p.featured desc, p.published_at desc, pi.sort_order, pi.created_at limit 1) as key
    from categories c order by c.sort_order, c.name`);
  return rows.rows.filter((r) => r.count > 0).map((r) => ({ ...r, image: mediaUrl(r.key) }));
}

export async function listCollections({ featuredOnly = false } = {}) {
  const rows = await db.select({
    id: schema.collections.id, slug: schema.collections.slug, name: schema.collections.name, description: schema.collections.description,
    bundlePriceUsd: schema.collections.bundlePriceUsd, featured: schema.collections.featured,
    count: sql<number>`(select count(*)::int from collection_products cp join products p on p.id = cp.product_id where cp.collection_id = "collections"."id" and p.status = 'published')`,
    sumUsd: sql<number>`(select coalesce(sum(p.price_usd),0)::int from collection_products cp join products p on p.id = cp.product_id where cp.collection_id = "collections"."id" and p.status = 'published')`,
    images: sql<string[]>`(select coalesce(array_agg(k), '{}') from (select (select storage_key from product_images pi where pi.product_id = p.id order by sort_order, created_at limit 1) k from collection_products cp join products p on p.id = cp.product_id where cp.collection_id = "collections"."id" and p.status='published' order by cp.sort_order limit 3) s where k is not null)`,
  }).from(schema.collections)
    .where(featuredOnly ? and(eq(schema.collections.published, true), eq(schema.collections.featured, true)) : eq(schema.collections.published, true))
    .orderBy(asc(schema.collections.sortOrder), asc(schema.collections.name));
  return rows.map((r) => ({ ...r, images: (r.images ?? []).map((k) => mediaUrl(k)!) }));
}

export async function allTech(): Promise<string[]> {
  const r = await db.execute<{ t: string }>(sql`select distinct jsonb_array_elements_text(tech_stack) t from products where status = 'published' order by 1`);
  return r.rows.map((x) => x.t);
}

export async function recordView(productId: string) {
  await db.execute(sql`insert into product_views_daily (product_id, day, views) values (${productId}, current_date, 1)
    on conflict (product_id, day) do update set views = product_views_daily.views + 1`);
  await db.update(schema.products).set({ viewsCount: sql`${schema.products.viewsCount} + 1` }).where(eq(schema.products.id, productId));
}
