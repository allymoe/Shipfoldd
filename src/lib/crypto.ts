import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";

export const randomToken = (bytes = 32) => randomBytes(bytes).toString("base64url");
export const sha256 = (input: string | Buffer) => createHash("sha256").update(input).digest("hex");

export function hmac(secret: string, data: string, alg: "sha256" | "sha512" = "sha256", enc: "hex" | "base64url" = "base64url") {
  return createHmac(alg, secret).update(data).digest(enc);
}

export function safeEqual(a: string, b: string) {
  const ab = Buffer.from(a), bb = Buffer.from(b);
  return ab.length === bb.length && timingSafeEqual(ab, bb);
}

/** Compact signed token: base64url(json).signature, with an expiry (seconds since epoch). */
export function signPayload(secret: string, payload: Record<string, unknown>, ttlSeconds: number) {
  const body = Buffer.from(JSON.stringify({ ...payload, exp: Math.floor(Date.now() / 1000) + ttlSeconds })).toString("base64url");
  return `${body}.${hmac(secret, body)}`;
}

export function verifyPayload<T extends Record<string, unknown>>(secret: string, token: string): (T & { exp: number }) | null {
  const [body, sig] = token.split(".");
  if (!body || !sig || !safeEqual(sig, hmac(secret, body))) return null;
  try {
    const data = JSON.parse(Buffer.from(body, "base64url").toString()) as T & { exp: number };
    if (typeof data.exp !== "number" || data.exp < Math.floor(Date.now() / 1000)) return null;
    return data;
  } catch {
    return null;
  }
}
