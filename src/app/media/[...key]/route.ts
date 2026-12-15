import { storage, mimeFor } from "@/lib/storage";

/** Public media (screenshots, videos) for the local storage driver. With S3 + S3_PUBLIC_URL, media is served from the CDN instead. */
export async function GET(req: Request, ctx: { params: Promise<{ key: string[] }> }) {
  const { key } = await ctx.params;
  const k = `public/${key.join("/")}`;
  if (k.includes("..") || k.startsWith("public/previews/")) return new Response("Not found", { status: 404 });
  const obj = await storage().get(k).catch(() => null);
  if (!obj) return new Response("Not found", { status: 404 });
  const type = obj.contentType ?? mimeFor(k);
  const headers: Record<string, string> = {
    "Content-Type": type, "Cache-Control": "public, max-age=31536000, immutable", "X-Content-Type-Options": "nosniff",
    "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; sandbox",
  };
  if (obj.size) headers["Content-Length"] = String(obj.size);
  // basic range support so <video> can seek
  const range = req.headers.get("range");
  if (range && obj.size && type.startsWith("video/")) {
    const m = range.match(/bytes=(\d*)-(\d*)/);
    if (m) {
      const start = m[1] ? Number(m[1]) : 0; const end = m[2] ? Math.min(Number(m[2]), obj.size - 1) : obj.size - 1;
      const reader = obj.body.getReader(); const chunks: Uint8Array[] = []; let read = 0;
      for (;;) { const { done, value } = await reader.read(); if (done) break; chunks.push(value); read += value.length; if (read > end) break; }
      reader.cancel().catch(() => {});
      const buf = Buffer.concat(chunks).subarray(start, end + 1);
      return new Response(buf, { status: 206, headers: { ...headers, "Content-Range": `bytes ${start}-${end}/${obj.size}`, "Content-Length": String(buf.length), "Accept-Ranges": "bytes" } });
    }
  }
  return new Response(obj.body, { headers: { ...headers, "Accept-Ranges": "bytes" } });
}
