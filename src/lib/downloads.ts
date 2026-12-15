import "server-only";
import { and, desc, eq, isNull } from "drizzle-orm";
import { db, schema } from "@/db";
import { env } from "./env";
import { signPayload, verifyPayload } from "./crypto";

const TTL = 5 * 60; // download links live 5 minutes and are bound to the signed-in user

export const signDownload = (userId: string, productId: string) => signPayload(env.appSecret, { u: userId, p: productId, k: "dl" }, TTL);
export const verifyDownload = (token: string) => {
  const d = verifyPayload<{ u: string; p: string; k: string }>(env.appSecret, token);
  return d && d.k === "dl" ? d : null;
};

export async function hasEntitlement(userId: string, productId: string) {
  const e = await db.query.entitlements.findFirst({
    where: and(eq(schema.entitlements.userId, userId), eq(schema.entitlements.productId, productId), isNull(schema.entitlements.revokedAt)),
  });
  return Boolean(e);
}

export async function latestVersion(productId: string) {
  return db.query.productVersions.findFirst({ where: eq(schema.productVersions.productId, productId), orderBy: desc(schema.productVersions.createdAt) });
}
