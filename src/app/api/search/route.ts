import { listProducts } from "@/lib/catalog";
import { pricing } from "@/lib/display";
import { rateLimit } from "@/lib/rate-limit";
import { clientIp } from "@/lib/request";

export async function GET(req: Request) {
  const q = new URL(req.url).searchParams.get("q")?.slice(0, 100) ?? "";
  const rl = await rateLimit(`search:${await clientIp()}`, 120, 60);
  if (!rl.ok) return Response.json({ items: [] }, { status: 429 });
  const [{ items }, { tag }] = await Promise.all([listProducts({ q, perPage: 8, sort: q ? undefined : "popular" }), pricing()]);
  return Response.json({
    items: items.map((p) => ({ slug: p.slug, name: p.name, tagline: p.tagline, type: p.type, image: p.image, price: tag(p.priceUsd, p.compareAtUsd, p.priceKesOverride).price })),
  });
}
