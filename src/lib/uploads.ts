import "server-only";
import path from "node:path";
import JSZip from "jszip";
import { randomToken, sha256 } from "./crypto";
import { storage, mimeFor } from "./storage";

export type UploadKind = "image" | "video" | "zip";
const LIMITS: Record<UploadKind, number> = {
  image: 10 * 1024 * 1024,
  video: 200 * 1024 * 1024,
  zip: 500 * 1024 * 1024,
};

/** Detect a file type from its first bytes — never trust the client's file name or MIME type. */
export function sniff(buf: Buffer): { kind: UploadKind; ext: string; mime: string } | null {
  const h = buf.subarray(0, 16);
  if (h[0] === 0x89 && h.toString("ascii", 1, 4) === "PNG") return { kind: "image", ext: "png", mime: "image/png" };
  if (h[0] === 0xff && h[1] === 0xd8 && h[2] === 0xff) return { kind: "image", ext: "jpg", mime: "image/jpeg" };
  if (h.toString("ascii", 0, 4) === "RIFF" && h.toString("ascii", 8, 12) === "WEBP") return { kind: "image", ext: "webp", mime: "image/webp" };
  if (h.toString("ascii", 0, 6) === "GIF89a" || h.toString("ascii", 0, 6) === "GIF87a") return { kind: "image", ext: "gif", mime: "image/gif" };
  if (h.toString("ascii", 4, 8) === "ftyp") return { kind: "video", ext: "mp4", mime: "video/mp4" };
  if (h[0] === 0x1a && h[1] === 0x45 && h[2] === 0xdf && h[3] === 0xa3) return { kind: "video", ext: "webm", mime: "video/webm" };
  if (h[0] === 0x50 && h[1] === 0x4b && (h[2] === 0x03 || h[2] === 0x05) ) return { kind: "zip", ext: "zip", mime: "application/zip" };
  return null;
}

export class UploadError extends Error {}

export async function storeUpload(buf: Buffer, expected: UploadKind, folder: string) {
  const t = sniff(buf);
  if (!t || t.kind !== expected) throw new UploadError(`That file isn't a valid ${expected === "zip" ? "ZIP archive" : expected}.`);
  if (buf.length > LIMITS[expected]) throw new UploadError(`File is too large (max ${Math.round(LIMITS[expected] / 1048576)} MB).`);
  const visibility = expected === "zip" ? "private" : "public";
  const key = `${visibility}/${folder}/${Date.now()}-${randomToken(6)}.${t.ext}`;
  await storage().put(key, buf, t.mime);
  return { key, size: buf.length, sha256: sha256(buf), mime: t.mime };
}

const MAX_PREVIEW_FILES = 2000;
const MAX_PREVIEW_BYTES = 150 * 1024 * 1024;
const ALLOWED_PREVIEW_EXT = new Set(["html", "htm", "css", "js", "mjs", "json", "svg", "png", "jpg", "jpeg", "webp", "gif", "avif", "ico", "woff", "woff2", "ttf", "otf", "mp4", "webm", "mp3", "txt", "map", "wasm"]);

/**
 * Extract a demo bundle (a ZIP of static files) into public storage for live previews.
 * Guards against zip-slip paths, zip bombs and unexpected file types.
 */
export async function extractPreviewBundle(zipBuf: Buffer, productId: string) {
  if (sniff(zipBuf)?.kind !== "zip") throw new UploadError("Demo bundle must be a ZIP archive.");
  const zip = await JSZip.loadAsync(zipBuf);
  const entries = Object.values(zip.files).filter((f) => !f.dir && !f.name.startsWith("__MACOSX/") && !path.basename(f.name).startsWith("."));
  if (entries.length === 0) throw new UploadError("The demo bundle is empty.");
  if (entries.length > MAX_PREVIEW_FILES) throw new UploadError("The demo bundle has too many files.");

  // If every file sits in one top-level folder, strip it.
  const first = entries[0].name.split("/")[0];
  const strip = entries.every((e) => e.name.startsWith(first + "/")) ? first.length + 1 : 0;

  const prefix = `public/previews/${productId}/${Date.now()}-${randomToken(4)}`;
  let total = 0; let entry: string | null = null;
  for (const e of entries) {
    const original = (e as unknown as { unsafeOriginalName?: string }).unsafeOriginalName ?? e.name;
    if (original.includes("..") || original.startsWith("/") || original.includes("\\")) throw new UploadError(`Unsafe path in ZIP: ${original}`);
    const rel = path.posix.normalize(e.name.slice(strip));
    if (rel.startsWith("../") || rel.startsWith("/") || rel.includes("\\")) throw new UploadError(`Unsafe path in ZIP: ${e.name}`);
    if (!/^[A-Za-z0-9._\-/ ]+$/.test(rel)) continue; // skip files with exotic names
    const ext = rel.split(".").pop()?.toLowerCase() ?? "";
    if (!ALLOWED_PREVIEW_EXT.has(ext)) continue;
    const data = await e.async("nodebuffer");
    total += data.length;
    if (total > MAX_PREVIEW_BYTES) throw new UploadError("The demo bundle is too large once extracted.");
    await storage().put(`${prefix}/${rel.replace(/ /g, "_")}`, data, mimeFor(rel));
    if (rel === "index.html" || (!entry && rel.endsWith("index.html"))) entry = rel;
  }
  if (!entry) throw new UploadError("The demo bundle needs an index.html file.");
  return { prefix, entry };
}
