import "server-only";
import type { ProductCard as Card } from "@/lib/catalog";
import type { CardData } from "./ProductCard";
import type { PriceTag } from "@/lib/display";

export const toCardData = (c: Card, tag: (usd: number, cmp?: number | null, kes?: number | null) => PriceTag, badge?: string | null): CardData => ({
  slug: c.slug, name: c.name, tagline: c.tagline, type: c.type, image: c.image, video: c.video, categoryName: c.categoryName,
  techStack: c.techStack, ratingAvg: c.ratingAvg, ratingCount: c.ratingCount, hasPreview: c.hasPreview,
  tag: tag(c.priceUsd, c.compareAtUsd, c.priceKesOverride), badge: c.available ? (badge ?? null) : "Coming soon", available: c.available,
});
