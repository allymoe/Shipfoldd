import { sql, type SQL } from "drizzle-orm";
import {
  pgTable, pgEnum, uuid, text, integer, boolean, timestamp, jsonb, primaryKey,
  index, uniqueIndex, date, serial, customType, numeric, bigint,
} from "drizzle-orm/pg-core";

const tsvector = customType<{ data: string }>({ dataType: () => "tsvector" });
const ts = (name: string) => timestamp(name, { withTimezone: true, mode: "date" });
const createdAt = () => ts("created_at").notNull().defaultNow();
const updatedAt = () => ts("updated_at").notNull().defaultNow().$onUpdate(() => new Date());

/* ───────────────────────── enums ───────────────────────── */
export const roleEnum = pgEnum("user_role", ["customer", "admin"]);
export const productTypeEnum = pgEnum("product_type", ["template", "component", "app"]);
export const productStatusEnum = pgEnum("product_status", ["draft", "published", "archived"]);
export const orderStatusEnum = pgEnum("order_status", [
  "pending", "awaiting_payment", "paid", "failed", "cancelled", "refunded", "partially_refunded",
]);
export const paymentStatusEnum = pgEnum("payment_status", ["initiated", "pending", "succeeded", "failed", "refunded"]);
export const currencyEnum = pgEnum("currency", ["USD", "KES"]);
export const authTokenTypeEnum = pgEnum("auth_token_type", ["verify_email", "password_reset"]);
export const discountTypeEnum = pgEnum("discount_type", ["percent", "fixed"]);
export const entitlementSourceEnum = pgEnum("entitlement_source", ["purchase", "bundle", "admin_grant", "free"]);

/* ───────────────────────── users & auth ───────────────────────── */
export const users = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),
  email: text("email").notNull(),
  name: text("name").notNull(),
  passwordHash: text("password_hash").notNull(),
  role: roleEnum("role").notNull().default("customer"),
  emailVerifiedAt: ts("email_verified_at"),
  disabledAt: ts("disabled_at"),
  country: text("country"),
  preferredCurrency: currencyEnum("preferred_currency").notNull().default("USD"),
  marketingOptIn: boolean("marketing_opt_in").notNull().default(false),
  lastLoginAt: ts("last_login_at"),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
}, (t) => [uniqueIndex("users_email_uq").on(sql`lower(${t.email})`)]);

export const sessions = pgTable("sessions", {
  id: text("id").primaryKey(), // sha256 of the cookie token
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  expiresAt: ts("expires_at").notNull(),
  ip: text("ip"),
  userAgent: text("user_agent"),
  createdAt: createdAt(),
}, (t) => [index("sessions_user_idx").on(t.userId)]);

export const authTokens = pgTable("auth_tokens", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  type: authTokenTypeEnum("type").notNull(),
  tokenHash: text("token_hash").notNull(),
  expiresAt: ts("expires_at").notNull(),
  usedAt: ts("used_at"),
  createdAt: createdAt(),
}, (t) => [uniqueIndex("auth_tokens_hash_uq").on(t.tokenHash)]);

/* ───────────────────────── catalogue ───────────────────────── */
export const categories = pgTable("categories", {
  id: uuid("id").primaryKey().defaultRandom(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  description: text("description").notNull().default(""),
  sortOrder: integer("sort_order").notNull().default(0),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

export const products = pgTable("products", {
  id: uuid("id").primaryKey().defaultRandom(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  tagline: text("tagline").notNull().default(""),
  description: text("description").notNull().default(""),
  type: productTypeEnum("type").notNull().default("template"),
  categoryId: uuid("category_id").references(() => categories.id, { onDelete: "set null" }),
  status: productStatusEnum("status").notNull().default("draft"),
  priceUsd: integer("price_usd").notNull().default(0), // cents
  compareAtUsd: integer("compare_at_usd"), // cents, "regular price" for sales
  priceKesOverride: integer("price_kes_override"), // KES cents; if null converted from USD
  features: jsonb("features").$type<string[]>().notNull().default([]),
  techStack: jsonb("tech_stack").$type<string[]>().notNull().default([]),
  tags: jsonb("tags").$type<string[]>().notNull().default([]),
  whatsIncluded: jsonb("whats_included").$type<string[]>().notNull().default([]),
  documentation: text("documentation").notNull().default(""),
  installation: text("installation").notNull().default(""),
  demoUrl: text("demo_url"), // external live demo
  previewPrefix: text("preview_prefix"), // storage prefix of an uploaded, extracted demo bundle
  previewEntry: text("preview_entry").notNull().default("index.html"),
  videoKey: text("video_key"),
  posterKey: text("poster_key"),
  featured: boolean("featured").notNull().default(false),
  dependencies: integer("dependencies").notNull().default(0),
  codeSizeKb: integer("code_size_kb"),
  metaTitle: text("meta_title"),
  metaDescription: text("meta_description"),
  viewsCount: integer("views_count").notNull().default(0),
  salesCount: integer("sales_count").notNull().default(0),
  ratingAvg: numeric("rating_avg", { precision: 3, scale: 2 }).notNull().default("0"),
  ratingCount: integer("rating_count").notNull().default(0),
  publishedAt: ts("published_at"),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
  search: tsvector("search").generatedAlwaysAs(
    (): SQL => sql`setweight(to_tsvector('english', coalesce(${products.name}, '')), 'A') ||
      setweight(to_tsvector('english', coalesce(${products.tagline}, '')), 'B') ||
      setweight(to_tsvector('english', coalesce(${products.description}, '')), 'C')`,
  ),
}, (t) => [
  index("products_status_idx").on(t.status),
  index("products_category_idx").on(t.categoryId),
  index("products_search_idx").using("gin", t.search),
]);

export const productImages = pgTable("product_images", {
  id: uuid("id").primaryKey().defaultRandom(),
  productId: uuid("product_id").notNull().references(() => products.id, { onDelete: "cascade" }),
  storageKey: text("storage_key").notNull(),
  alt: text("alt").notNull().default(""),
  sortOrder: integer("sort_order").notNull().default(0),
  createdAt: createdAt(),
}, (t) => [index("product_images_product_idx").on(t.productId)]);

export const productVersions = pgTable("product_versions", {
  id: uuid("id").primaryKey().defaultRandom(),
  productId: uuid("product_id").notNull().references(() => products.id, { onDelete: "cascade" }),
  version: text("version").notNull(),
  notes: text("notes").notNull().default(""),
  storageKey: text("storage_key").notNull(),
  fileName: text("file_name").notNull(),
  sizeBytes: bigint("size_bytes", { mode: "number" }).notNull(),
  sha256: text("sha256").notNull(),
  createdAt: createdAt(),
}, (t) => [index("product_versions_product_idx").on(t.productId, t.createdAt)]);

export const productCodeSamples = pgTable("product_code_samples", {
  id: uuid("id").primaryKey().defaultRandom(),
  productId: uuid("product_id").notNull().references(() => products.id, { onDelete: "cascade" }),
  filename: text("filename").notNull(),
  language: text("language").notNull().default("html"),
  code: text("code").notNull(),
  sortOrder: integer("sort_order").notNull().default(0),
});

export const collections = pgTable("collections", {
  id: uuid("id").primaryKey().defaultRandom(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  description: text("description").notNull().default(""),
  bundlePriceUsd: integer("bundle_price_usd"), // null → not sold as a bundle
  featured: boolean("featured").notNull().default(false),
  published: boolean("published").notNull().default(true),
  sortOrder: integer("sort_order").notNull().default(0),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

export const collectionProducts = pgTable("collection_products", {
  collectionId: uuid("collection_id").notNull().references(() => collections.id, { onDelete: "cascade" }),
  productId: uuid("product_id").notNull().references(() => products.id, { onDelete: "cascade" }),
  sortOrder: integer("sort_order").notNull().default(0),
}, (t) => [primaryKey({ columns: [t.collectionId, t.productId] })]);

/* ───────────────────────── cart ───────────────────────── */
export const carts = pgTable("carts", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").references(() => users.id, { onDelete: "cascade" }),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
}, (t) => [index("carts_user_idx").on(t.userId)]);

export const cartItems = pgTable("cart_items", {
  id: uuid("id").primaryKey().defaultRandom(),
  cartId: uuid("cart_id").notNull().references(() => carts.id, { onDelete: "cascade" }),
  productId: uuid("product_id").references(() => products.id, { onDelete: "cascade" }),
  collectionId: uuid("collection_id").references(() => collections.id, { onDelete: "cascade" }),
  createdAt: createdAt(),
}, (t) => [
  uniqueIndex("cart_items_product_uq").on(t.cartId, t.productId).where(sql`${t.productId} is not null`),
  uniqueIndex("cart_items_collection_uq").on(t.cartId, t.collectionId).where(sql`${t.collectionId} is not null`),
]);

/* ───────────────────────── discounts ───────────────────────── */
export const discountCodes = pgTable("discount_codes", {
  id: uuid("id").primaryKey().defaultRandom(),
  code: text("code").notNull(),
  description: text("description").notNull().default(""),
  type: discountTypeEnum("type").notNull(),
  value: integer("value").notNull(), // percent (1-100) or USD cents
  minSubtotalUsd: integer("min_subtotal_usd").notNull().default(0),
  maxRedemptions: integer("max_redemptions"),
  redemptions: integer("redemptions").notNull().default(0),
  perUserLimit: integer("per_user_limit"),
  productIds: jsonb("product_ids").$type<string[]>().notNull().default([]), // empty → whole cart
  automatic: boolean("automatic").notNull().default(false), // campaign applied without a code
  active: boolean("active").notNull().default(true),
  startsAt: ts("starts_at"),
  endsAt: ts("ends_at"),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
}, (t) => [uniqueIndex("discount_codes_code_uq").on(sql`upper(${t.code})`)]);

/* ───────────────────────── orders & payments ───────────────────────── */
export const orders = pgTable("orders", {
  id: uuid("id").primaryKey().defaultRandom(),
  number: serial("number").notNull().unique(),
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "restrict" }),
  status: orderStatusEnum("status").notNull().default("pending"),
  currency: currencyEnum("currency").notNull().default("USD"),
  subtotal: integer("subtotal").notNull(), // minor units of `currency`
  discountTotal: integer("discount_total").notNull().default(0),
  total: integer("total").notNull(),
  totalUsd: integer("total_usd").notNull(), // cents, for reporting
  exchangeRate: numeric("exchange_rate", { precision: 12, scale: 4 }).notNull().default("1"),
  discountCodeId: uuid("discount_code_id").references(() => discountCodes.id, { onDelete: "set null" }),
  discountCode: text("discount_code"),
  paymentProvider: text("payment_provider"),
  email: text("email").notNull(),
  customerName: text("customer_name").notNull(),
  billingCountry: text("billing_country"),
  ip: text("ip"),
  paidAt: ts("paid_at"),
  refundedAt: ts("refunded_at"),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
}, (t) => [index("orders_user_idx").on(t.userId), index("orders_status_idx").on(t.status, t.createdAt)]);

export const orderItems = pgTable("order_items", {
  id: uuid("id").primaryKey().defaultRandom(),
  orderId: uuid("order_id").notNull().references(() => orders.id, { onDelete: "cascade" }),
  productId: uuid("product_id").references(() => products.id, { onDelete: "set null" }),
  collectionId: uuid("collection_id").references(() => collections.id, { onDelete: "set null" }),
  name: text("name").notNull(),
  unitPrice: integer("unit_price").notNull(),
  unitPriceUsd: integer("unit_price_usd").notNull(),
}, (t) => [index("order_items_order_idx").on(t.orderId)]);

export const payments = pgTable("payments", {
  id: uuid("id").primaryKey().defaultRandom(),
  orderId: uuid("order_id").notNull().references(() => orders.id, { onDelete: "cascade" }),
  provider: text("provider").notNull(),
  providerRef: text("provider_ref").notNull(), // session id / order id / CheckoutRequestID / reference
  captureRef: text("capture_ref"), // provider id used for refunds (payment_intent, capture id, receipt)
  status: paymentStatusEnum("status").notNull().default("initiated"),
  amount: integer("amount").notNull(),
  currency: currencyEnum("currency").notNull(),
  phone: text("phone"),
  failureReason: text("failure_reason"),
  raw: jsonb("raw").$type<Record<string, unknown>>().notNull().default({}),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
}, (t) => [uniqueIndex("payments_provider_ref_uq").on(t.provider, t.providerRef), index("payments_order_idx").on(t.orderId)]);

export const paymentEvents = pgTable("payment_events", {
  id: uuid("id").primaryKey().defaultRandom(),
  provider: text("provider").notNull(),
  eventId: text("event_id").notNull(),
  type: text("type").notNull(),
  payload: jsonb("payload").$type<Record<string, unknown>>().notNull(),
  processedAt: ts("processed_at"),
  error: text("error"),
  createdAt: createdAt(),
}, (t) => [uniqueIndex("payment_events_uq").on(t.provider, t.eventId)]);

export const refunds = pgTable("refunds", {
  id: uuid("id").primaryKey().defaultRandom(),
  orderId: uuid("order_id").notNull().references(() => orders.id, { onDelete: "cascade" }),
  paymentId: uuid("payment_id").references(() => payments.id, { onDelete: "set null" }),
  amount: integer("amount").notNull(),
  currency: currencyEnum("currency").notNull(),
  reason: text("reason").notNull().default(""),
  status: text("status").notNull().default("pending"), // pending | succeeded | failed | manual
  providerRef: text("provider_ref"),
  revokeAccess: boolean("revoke_access").notNull().default(true),
  createdBy: uuid("created_by").references(() => users.id, { onDelete: "set null" }),
  createdAt: createdAt(),
});

/* ───────────────────────── delivery ───────────────────────── */
export const entitlements = pgTable("entitlements", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  productId: uuid("product_id").notNull().references(() => products.id, { onDelete: "cascade" }),
  orderId: uuid("order_id").references(() => orders.id, { onDelete: "set null" }),
  source: entitlementSourceEnum("source").notNull(),
  revokedAt: ts("revoked_at"),
  createdAt: createdAt(),
}, (t) => [
  uniqueIndex("entitlements_active_uq").on(t.userId, t.productId).where(sql`${t.revokedAt} is null`),
  index("entitlements_order_idx").on(t.orderId),
]);

export const downloads = pgTable("downloads", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").references(() => users.id, { onDelete: "set null" }),
  productId: uuid("product_id").references(() => products.id, { onDelete: "set null" }),
  versionId: uuid("version_id").references(() => productVersions.id, { onDelete: "set null" }),
  ip: text("ip"),
  userAgent: text("user_agent"),
  createdAt: createdAt(),
}, (t) => [index("downloads_created_idx").on(t.createdAt), index("downloads_user_idx").on(t.userId)]);

/* ───────────────────────── engagement ───────────────────────── */
export const reviews = pgTable("reviews", {
  id: uuid("id").primaryKey().defaultRandom(),
  productId: uuid("product_id").notNull().references(() => products.id, { onDelete: "cascade" }),
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  rating: integer("rating").notNull(),
  body: text("body").notNull().default(""),
  hidden: boolean("hidden").notNull().default(false),
  createdAt: createdAt(),
}, (t) => [uniqueIndex("reviews_product_user_uq").on(t.productId, t.userId)]);

export const favorites = pgTable("favorites", {
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  productId: uuid("product_id").notNull().references(() => products.id, { onDelete: "cascade" }),
  createdAt: createdAt(),
}, (t) => [primaryKey({ columns: [t.userId, t.productId] })]);

export const productViewsDaily = pgTable("product_views_daily", {
  productId: uuid("product_id").notNull().references(() => products.id, { onDelete: "cascade" }),
  day: date("day").notNull(),
  views: integer("views").notNull().default(0),
}, (t) => [primaryKey({ columns: [t.productId, t.day] })]);

export const inquiries = pgTable("inquiries", {
  id: uuid("id").primaryKey().defaultRandom(),
  productId: uuid("product_id").references(() => products.id, { onDelete: "set null" }),
  userId: uuid("user_id").references(() => users.id, { onDelete: "set null" }),
  name: text("name").notNull().default(""),
  email: text("email").notNull(),
  kind: text("kind").notNull().default("question"),
  message: text("message").notNull(),
  status: text("status").notNull().default("open"), // open | answered | closed
  createdAt: createdAt(),
});

export const newsletterSubscribers = pgTable("newsletter_subscribers", {
  id: uuid("id").primaryKey().defaultRandom(),
  email: text("email").notNull(),
  subscribed: boolean("subscribed").notNull().default(true),
  unsubscribeToken: text("unsubscribe_token").notNull(),
  source: text("source").notNull().default("footer"),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
}, (t) => [uniqueIndex("newsletter_email_uq").on(sql`lower(${t.email})`)]);

/* ───────────────────────── content & ops ───────────────────────── */
export const settings = pgTable("settings", {
  key: text("key").primaryKey(),
  value: jsonb("value").notNull(),
  updatedAt: updatedAt(),
});

export const pages = pgTable("pages", {
  slug: text("slug").primaryKey(),
  title: text("title").notNull(),
  body: text("body").notNull().default(""),
  updatedAt: updatedAt(),
});

export const banners = pgTable("banners", {
  id: uuid("id").primaryKey().defaultRandom(),
  text: text("text").notNull(),
  link: text("link"),
  active: boolean("active").notNull().default(true),
  startsAt: ts("starts_at"),
  endsAt: ts("ends_at"),
  createdAt: createdAt(),
});

export const broadcasts = pgTable("broadcasts", {
  id: uuid("id").primaryKey().defaultRandom(),
  subject: text("subject").notNull(),
  body: text("body").notNull(),
  audience: text("audience").notNull(), // all_customers | buyers | newsletter | product:<id>
  sentCount: integer("sent_count").notNull().default(0),
  createdBy: uuid("created_by").references(() => users.id, { onDelete: "set null" }),
  createdAt: createdAt(),
});

export const emailLog = pgTable("email_log", {
  id: uuid("id").primaryKey().defaultRandom(),
  to: text("to").notNull(),
  subject: text("subject").notNull(),
  template: text("template").notNull(),
  status: text("status").notNull(), // sent | failed | logged
  error: text("error"),
  body: text("body"), // stored only with EMAIL_DRIVER=log (development)
  createdAt: createdAt(),
}, (t) => [index("email_log_created_idx").on(t.createdAt)]);

export const auditLogs = pgTable("audit_logs", {
  id: uuid("id").primaryKey().defaultRandom(),
  actorId: uuid("actor_id").references(() => users.id, { onDelete: "set null" }),
  action: text("action").notNull(),
  entityType: text("entity_type"),
  entityId: text("entity_id"),
  ip: text("ip"),
  metadata: jsonb("metadata").$type<Record<string, unknown>>().notNull().default({}),
  createdAt: createdAt(),
}, (t) => [index("audit_logs_created_idx").on(t.createdAt)]);

export const rateLimits = pgTable("rate_limits", {
  key: text("key").primaryKey(),
  windowStart: ts("window_start").notNull(),
  count: integer("count").notNull().default(0),
});

export type User = typeof users.$inferSelect;
export type Product = typeof products.$inferSelect;
export type Order = typeof orders.$inferSelect;
export type Collection = typeof collections.$inferSelect;
export type Category = typeof categories.$inferSelect;
export type DiscountCode = typeof discountCodes.$inferSelect;
export type Payment = typeof payments.$inferSelect;
