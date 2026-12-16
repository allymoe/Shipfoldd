import Link from "next/link";
import { and, desc, eq, gte, isNull, lte, or } from "drizzle-orm";
import { db, schema } from "@/db";

export async function AnnouncementBar() {
  const now = new Date();
  const b = await db.query.banners.findFirst({
    where: and(eq(schema.banners.active, true),
      or(isNull(schema.banners.startsAt), lte(schema.banners.startsAt, now)),
      or(isNull(schema.banners.endsAt), gte(schema.banners.endsAt, now))),
    orderBy: desc(schema.banners.createdAt),
  });
  if (!b) return null;
  const inner = <span className="font-medium">{b.text}</span>;
  return (
    <div className="bg-ink px-4 py-2 print:hidden text-center text-[0.8125rem] text-bg [text-wrap:balance]">
      {b.link ? <Link href={b.link} className="underline-offset-4 hover:underline">{inner}</Link> : inner}
    </div>
  );
}
