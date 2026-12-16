import "server-only";
import fs from "node:fs";
import fsp from "node:fs/promises";
import path from "node:path";
import { Readable } from "node:stream";
import { S3Client, PutObjectCommand, GetObjectCommand, DeleteObjectCommand, HeadObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { env } from "../env";

/**
 * Storage keys are namespaced:
 *   public/…   — screenshots, videos, demo bundles (served openly)
 *   private/…  — product ZIPs (only via entitlement-checked, signed download route)
 */
export interface StoredObject { body: ReadableStream<Uint8Array>; size?: number; contentType?: string }

export interface StorageDriver {
  put(key: string, data: Buffer, contentType: string): Promise<void>;
  get(key: string): Promise<StoredObject | null>;
  delete(key: string): Promise<void>;
  exists(key: string): Promise<boolean>;
  /** URL the browser can load directly (public keys), or null to serve through the app. */
  publicUrl(key: string): string | null;
  /** Short-lived direct download URL for private objects, or null to stream through the app. */
  signedDownloadUrl(key: string, fileName: string, ttlSeconds: number): Promise<string | null>;
}

export function assertSafeKey(key: string) {
  if (!/^(public|private)\/[A-Za-z0-9._\-/]+$/.test(key) || key.includes("..") || key.includes("//")) {
    throw new Error(`Unsafe storage key: ${key}`);
  }
}

class LocalStorage implements StorageDriver {
  constructor(private root: string) {}
  private file(key: string) { assertSafeKey(key); return path.join(path.resolve(this.root), key); }
  async put(key: string, data: Buffer) {
    const f = this.file(key);
    await fsp.mkdir(path.dirname(f), { recursive: true });
    await fsp.writeFile(f, data);
  }
  async get(key: string) {
    const f = this.file(key);
    try {
      const st = await fsp.stat(f);
      if (!st.isFile()) return null;
      return { body: Readable.toWeb(fs.createReadStream(f)) as ReadableStream<Uint8Array>, size: st.size };
    } catch { return null; }
  }
  async delete(key: string) { await fsp.rm(this.file(key), { force: true, recursive: true }); }
  async exists(key: string) { try { await fsp.access(this.file(key)); return true; } catch { return false; } }
  publicUrl() { return null; }
  async signedDownloadUrl() { return null; }
}

class S3Storage implements StorageDriver {
  private client = new S3Client({
    region: env.storage.region, endpoint: env.storage.endpoint, forcePathStyle: env.storage.forcePathStyle,
    credentials: { accessKeyId: env.storage.accessKeyId, secretAccessKey: env.storage.secretAccessKey },
  });
  private bucket = env.storage.bucket;
  async put(key: string, data: Buffer, contentType: string) {
    assertSafeKey(key);
    await this.client.send(new PutObjectCommand({
      Bucket: this.bucket, Key: key, Body: data, ContentType: contentType,
      CacheControl: key.startsWith("public/") ? "public, max-age=31536000, immutable" : "private, no-store",
    }));
  }
  async get(key: string) {
    assertSafeKey(key);
    try {
      const out = await this.client.send(new GetObjectCommand({ Bucket: this.bucket, Key: key }));
      if (!out.Body) return null;
      return { body: out.Body.transformToWebStream() as ReadableStream<Uint8Array>, size: out.ContentLength, contentType: out.ContentType };
    } catch (e) {
      if ((e as { name?: string }).name === "NoSuchKey") return null;
      throw e;
    }
  }
  async delete(key: string) { assertSafeKey(key); await this.client.send(new DeleteObjectCommand({ Bucket: this.bucket, Key: key })); }
  async exists(key: string) {
    try { await this.client.send(new HeadObjectCommand({ Bucket: this.bucket, Key: key })); return true; } catch { return false; }
  }
  publicUrl(key: string) {
    const base = env.storage.publicUrl;
    return base && key.startsWith("public/") ? `${base.replace(/\/$/, "")}/${key}` : null;
  }
  async signedDownloadUrl(key: string, fileName: string, ttlSeconds: number) {
    assertSafeKey(key);
    return getSignedUrl(this.client, new GetObjectCommand({
      Bucket: this.bucket, Key: key,
      ResponseContentDisposition: `attachment; filename="${fileName.replace(/[^A-Za-z0-9._-]/g, "_")}"`,
    }), { expiresIn: ttlSeconds });
  }
}

let driver: StorageDriver | null = null;
export function storage(): StorageDriver {
  driver ??= env.storage.driver === "s3" ? new S3Storage() : new LocalStorage(env.storage.localDir);
  return driver;
}

/** URL for a public media key: CDN/S3 URL when configured, otherwise the app's /media route. */
export function mediaUrl(key: string | null | undefined): string | null {
  if (!key) return null;
  return storage().publicUrl(key) ?? `/media/${key.replace(/^public\//, "")}`;
}

export const MIME: Record<string, string> = {
  html: "text/html; charset=utf-8", htm: "text/html; charset=utf-8", css: "text/css; charset=utf-8",
  js: "text/javascript; charset=utf-8", mjs: "text/javascript; charset=utf-8", json: "application/json",
  svg: "image/svg+xml", png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", webp: "image/webp", gif: "image/gif",
  avif: "image/avif", ico: "image/x-icon", woff: "font/woff", woff2: "font/woff2", ttf: "font/ttf", otf: "font/otf",
  mp4: "video/mp4", webm: "video/webm", mp3: "audio/mpeg", txt: "text/plain; charset=utf-8", map: "application/json",
  zip: "application/zip", wasm: "application/wasm",
};
export const mimeFor = (key: string) => MIME[key.split(".").pop()?.toLowerCase() ?? ""] ?? "application/octet-stream";
