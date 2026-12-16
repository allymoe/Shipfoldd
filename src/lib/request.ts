import "server-only";
import { headers } from "next/headers";
import { env } from "./env";

export async function clientIp(): Promise<string> {
  const h = await headers();
  if (env.trustProxy) {
    const fwd = h.get("x-forwarded-for")?.split(",")[0]?.trim();
    if (fwd) return fwd;
    const real = h.get("x-real-ip");
    if (real) return real;
  }
  return h.get("x-forwarded-for")?.split(",").pop()?.trim() || "unknown";
}

export async function userAgent() {
  return (await headers()).get("user-agent")?.slice(0, 300) ?? null;
}

/** CSRF defence for JSON/form API routes: the Origin (or Referer) must be our own app. */
export function isSameOrigin(req: Request): boolean {
  const origin = req.headers.get("origin") ?? req.headers.get("referer");
  if (!origin) return false;
  try {
    const o = new URL(origin);
    // Accept the public host (behind a proxy), the direct Host header, or the configured APP_URL.
    // Some proxies (e.g. GitHub Codespaces port forwarding) rewrite Origin to the local address.
    const hosts = [req.headers.get("x-forwarded-host"), req.headers.get("host")].filter(Boolean);
    return hosts.includes(o.host) || o.origin === new URL(env.appUrl).origin;
  } catch {
    return false;
  }
}
