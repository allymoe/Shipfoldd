import "server-only";
import { sql } from "drizzle-orm";
import { db } from "@/db";

const PAID = sql`('paid','partially_refunded','refunded')`;

export async function revenueByDay(days: number) {
  const r = await db.execute<{ day: string; usd: number; orders: number }>(sql`
    select to_char(d, 'YYYY-MM-DD') as day,
      coalesce(sum(o.total_usd) filter (where o.status in ('paid','partially_refunded')), 0)::int as usd,
      count(o.id) filter (where o.status in ('paid','partially_refunded','refunded'))::int as orders
    from generate_series(current_date - ${days - 1}::int, current_date, interval '1 day') d
    left join orders o on o.paid_at::date = d::date
    group by d order by d`);
  return r.rows;
}

export async function kpis(days: number) {
  const r = await db.execute<{ revenue: number; orders: number; customers: number; new_customers: number; views: number; downloads: number; refunds: number; aov: number }>(sql`
    select
      (select coalesce(sum(total_usd),0)::int from orders where status in ('paid','partially_refunded') and paid_at > now() - make_interval(days => ${days})) revenue,
      (select count(*)::int from orders where status in ${PAID} and paid_at > now() - make_interval(days => ${days})) orders,
      (select count(*)::int from users where role = 'customer') customers,
      (select count(*)::int from users where role = 'customer' and created_at > now() - make_interval(days => ${days})) new_customers,
      (select coalesce(sum(views),0)::int from product_views_daily where day > current_date - ${days}::int) views,
      (select count(*)::int from downloads where created_at > now() - make_interval(days => ${days})) downloads,
      (select count(*)::int from refunds where created_at > now() - make_interval(days => ${days})) refunds,
      (select coalesce(avg(total_usd),0)::int from orders where status in ('paid','partially_refunded') and paid_at > now() - make_interval(days => ${days})) aov`);
  return r.rows[0];
}

export async function topProducts(days: number, limit = 8) {
  const r = await db.execute<{ id: string; name: string; slug: string; units: number; usd: number; views: number }>(sql`
    select p.id, p.name, p.slug,
      count(oi.id)::int units, coalesce(sum(oi.unit_price_usd),0)::int usd,
      (select coalesce(sum(views),0)::int from product_views_daily v where v.product_id = p.id and v.day > current_date - ${days}::int) views
    from products p
    left join order_items oi on oi.product_id = p.id and exists (select 1 from orders o where o.id = oi.order_id and o.status in ('paid','partially_refunded') and o.paid_at > now() - make_interval(days => ${days}))
    group by p.id order by usd desc, views desc limit ${limit}`);
  return r.rows;
}

export async function revenueByProvider(days: number) {
  const r = await db.execute<{ provider: string; currency: string; orders: number; total: number; usd: number }>(sql`
    select coalesce(payment_provider,'—') provider, currency, count(*)::int orders, sum(total)::int total, sum(total_usd)::int usd
    from orders where status in ('paid','partially_refunded') and paid_at > now() - make_interval(days => ${days})
    group by 1, 2 order by usd desc`);
  return r.rows;
}

export async function downloadsByDay(days: number) {
  const r = await db.execute<{ day: string; n: number }>(sql`
    select to_char(d,'YYYY-MM-DD') as day, count(dl.id)::int as n from generate_series(current_date - ${days - 1}::int, current_date, interval '1 day') d
    left join downloads dl on dl.created_at::date = d::date group by d order by d`);
  return r.rows;
}
