"use server";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { cartLines, findCartId, getCurrency, ownedProductIds, DISCOUNT_COOKIE } from "@/lib/cart";
import { resolveDiscount } from "@/lib/discounts";
import { computeTotals } from "@/lib/pricing";
import { getSettings } from "@/lib/settings";
import { availableProviders, chargeCurrency, getProvider } from "@/lib/payments";
import { createOrder, startPayment, markOrderPaid, CheckoutError } from "@/lib/orders";
import { rateLimit } from "@/lib/rate-limit";
import { clientIp } from "@/lib/request";
import { env } from "@/lib/env";

export type CheckoutState = { error?: string; codeMessage?: string } | null;

export async function applyDiscount(_: CheckoutState, form: FormData): Promise<CheckoutState> {
  const code = String(form.get("code") ?? "").trim().slice(0, 40);
  if (!code) return { error: "Enter a code." };
  const rl = await rateLimit(`code:${await clientIp()}`, 20, 600);
  if (!rl.ok) return { error: "Too many attempts. Wait a few minutes." };
  const user = await getCurrentUser();
  const { rule, error } = await resolveDiscount(code, user?.id ?? null);
  if (!rule) return { error: error ?? "That code isn't valid." };
  const s = await getSettings();
  const totals = computeTotals(await cartLines(await findCartId()), await getCurrency(), s.kesPerUsd, rule);
  if (totals.discountError) return { error: totals.discountError };
  (await cookies()).set(DISCOUNT_COOKIE, rule.code, { httpOnly: true, sameSite: "lax", secure: env.isProd, path: "/", maxAge: 60 * 60 * 24 * 7 });
  revalidatePath("/cart"); revalidatePath("/checkout");
  return { codeMessage: `Code ${rule.code} applied.` };
}

export async function removeDiscount() {
  (await cookies()).delete(DISCOUNT_COOKIE);
  revalidatePath("/cart"); revalidatePath("/checkout");
}

const placeSchema = z.object({
  provider: z.enum(["stripe", "paypal", "mpesa", "paystack", "free"]),
  phone: z.string().max(20).optional(),
  country: z.string().max(2).optional(),
});

export async function placeOrder(_: CheckoutState, form: FormData): Promise<CheckoutState> {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/checkout");
  const parsed = placeSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: "Choose a payment method." };
  const ip = await clientIp();
  const rl = await rateLimit(`checkout:${user.id}`, 10, 600);
  if (!rl.ok) return { error: "Too many checkout attempts. Please wait a few minutes." };

  const owned = await ownedProductIds(user.id);
  const lines = (await cartLines(await findCartId())).filter((l) => !(l.kind === "product" && owned.has(l.id)));
  if (!lines.length) return { error: "Your cart is empty." };

  const code = (await cookies()).get(DISCOUNT_COOKIE)?.value ?? null;
  const preferred = await getCurrency();
  let target: string;
  try {
    const s = await getSettings();
    const { rule } = await resolveDiscount(code, user.id);
    const isFree = computeTotals(lines, preferred, s.kesPerUsd, rule).total === 0;

    if (isFree) {
      const order = await createOrder({ user, lines, currency: preferred, discountCode: code, provider: "free", ip, country: parsed.data.country });
      await markOrderPaid(null, { orderId: order.id });
      (await cookies()).delete(DISCOUNT_COOKIE);
      target = `/checkout/success/${order.id}`;
    } else {
      const provider = getProvider(parsed.data.provider);
      const allowed = await availableProviders();
      if (!provider || !allowed.some((p) => p.id === provider.id)) return { error: "That payment method isn't available right now." };
      const currency = chargeCurrency(provider, preferred);
      const order = await createOrder({ user, lines, currency, discountCode: code, provider: provider.id, ip, country: parsed.data.country });
      const { result } = await startPayment(order, provider.id, parsed.data.phone);
      target = result.type === "redirect" ? result.url : `/checkout/pending/${order.id}`;
    }
  } catch (e) {
    if (e instanceof CheckoutError) return { error: e.message };
    console.error("[checkout] failed", e);
    return { error: "Something went wrong starting your payment. Nothing was charged — please try again." };
  }
  redirect(target);
}
