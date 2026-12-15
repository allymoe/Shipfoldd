import Link from "next/link";
import { notFound } from "next/navigation";
import { asc, desc, eq, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import { mediaUrl } from "@/lib/storage";
import { formatBytes, formatDate } from "@/lib/text";
import {
  saveProduct, deleteProduct, deleteImage, moveImage, removeVideo, removeDemoBundle, deleteVersion, saveCodeSample, deleteCodeSample,
} from "@/app/actions/admin";
import { PageHead, Panel } from "@/components/admin/parts";
import { ProductForm } from "@/components/admin/ProductForm";
import { Uploader, ConfirmButton, ActionButton, ActionForm } from "@/components/admin/ui";
import { StatusBadge } from "@/components/ui/StatusBadge";

export const metadata = { title: "Edit product" };

export default async function EditProduct({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ created?: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const p = await db.query.products.findFirst({ where: eq(schema.products.id, id) });
  if (!p) notFound();
  const [categories, images, versions, samples, [stats]] = await Promise.all([
    db.query.categories.findMany({ orderBy: asc(schema.categories.sortOrder) }),
    db.query.productImages.findMany({ where: eq(schema.productImages.productId, id), orderBy: [asc(schema.productImages.sortOrder), asc(schema.productImages.createdAt)] }),
    db.query.productVersions.findMany({ where: eq(schema.productVersions.productId, id), orderBy: desc(schema.productVersions.createdAt) }),
    db.query.productCodeSamples.findMany({ where: eq(schema.productCodeSamples.productId, id), orderBy: asc(schema.productCodeSamples.sortOrder) }),
    db.execute<{ downloads: number; owners: number }>(sql`select (select count(*)::int from downloads where product_id = ${id}) downloads, (select count(*)::int from entitlements where product_id = ${id} and revoked_at is null) owners`).then((r) => r.rows),
  ]);
  const { created } = await searchParams;
  return (
    <>
      <PageHead title={p.name} sub={`/${p.slug} · ${stats.owners} owners · ${stats.downloads} downloads`}
        actions={<>
          <StatusBadge status={p.status} />
          <Link href={`/products/${p.slug}`} target="_blank" className="btn btn-ghost btn-sm">View in store</Link>
          <ConfirmButton onConfirm={deleteProduct.bind(null, p.id)} confirmLabel={p.salesCount ? "Archive — it has sales" : "Delete permanently?"}>Delete</ConfirmButton>
        </>} />
      {created && <p className="mb-4 rounded-xl bg-ok/10 p-3 text-sm">Product created. Now add screenshots, the downloadable ZIP and a live demo, then set it to Published.</p>}
      <div className="grid gap-6 2xl:grid-cols-[1fr_440px]">
        <Panel title="Details"><ProductForm action={saveProduct.bind(null, p.id)} p={p} categories={categories} /></Panel>
        <div className="space-y-6">
          <Panel title="Downloadable files" className="scroll-mt-6">
            <p className="mb-3 text-sm text-ink-2">Customers always download the newest version. Older versions are kept for the record.</p>
            <ul className="mb-4 divide-y divide-line text-sm">
              {versions.map((v, i) => (
                <li key={v.id} className="flex items-center justify-between gap-3 py-2.5">
                  <span><span className="font-semibold">{v.version}</span>{i === 0 && <span className="ml-2 rounded-full bg-ok/15 px-2 py-0.5 text-xs font-semibold text-ok">current</span>}
                    <span className="block text-xs text-ink-3">{v.fileName} · {formatBytes(v.sizeBytes)} · {formatDate(v.createdAt)}</span>{v.notes && <span className="block text-xs text-ink-2">{v.notes}</span>}</span>
                  <ConfirmButton onConfirm={deleteVersion.bind(null, v.id)} confirmLabel="Delete?">Delete</ConfirmButton>
                </li>
              ))}
              {!versions.length && <li className="py-2 text-hot">No file yet — customers can&apos;t download this product.</li>}
            </ul>
            <Uploader kind="zip" productId={p.id} accept=".zip,application/zip" label="Upload a new version (ZIP, max 500 MB)"
              extra={<div className="grid gap-2 sm:grid-cols-[120px_1fr]"><input name="version" required placeholder="1.0.0" className="input h-10" aria-label="Version" /><input name="notes" placeholder="What changed (shown in the changelog)" className="input h-10" aria-label="Release notes" /></div>} />
          </Panel>

          <Panel title="Screenshots">
            <div className="mb-4 grid grid-cols-2 gap-3">
              {images.map((im, i) => (
                <figure key={im.id} className="overflow-hidden rounded-lg bg-surface-2 hairline">
                  <img src={mediaUrl(im.storageKey)!} alt={im.alt} className="aspect-[16/10] w-full object-cover object-top" />
                  <figcaption className="flex items-center justify-between gap-1 p-1.5">
                    <span className="text-xs text-ink-3">{i === 0 ? "Cover" : `#${i + 1}`}</span>
                    <span className="flex gap-1">
                      <ActionButton onClick={moveImage.bind(null, im.id, -1)} className="btn btn-ghost h-7 px-2 text-xs">←</ActionButton>
                      <ActionButton onClick={moveImage.bind(null, im.id, 1)} className="btn btn-ghost h-7 px-2 text-xs">→</ActionButton>
                      <ConfirmButton onConfirm={deleteImage.bind(null, im.id)} className="btn btn-ghost h-7 px-2 text-xs" confirmLabel="Sure?">Remove</ConfirmButton>
                    </span>
                  </figcaption>
                </figure>
              ))}
            </div>
            <Uploader kind="image" productId={p.id} accept="image/png,image/jpeg,image/webp,image/gif" label="Add screenshots (PNG, JPG, WebP — 1440×900 works best)" multiple />
          </Panel>

          <Panel title="Video preview">
            {p.videoKey ? (
              <div className="mb-3 space-y-2"><video src={mediaUrl(p.videoKey)!} controls className="w-full rounded-lg" /><ConfirmButton onConfirm={removeVideo.bind(null, p.id)}>Remove video</ConfirmButton></div>
            ) : <p className="mb-3 text-sm text-ink-2">Short MP4 or WebM loops play when shoppers hover the product card.</p>}
            <div className="space-y-3">
              <Uploader kind="video" productId={p.id} accept="video/mp4,video/webm" label="Upload video (MP4/WebM, max 200 MB)" />
              <Uploader kind="poster" productId={p.id} accept="image/png,image/jpeg,image/webp" label="Video poster image (optional)" />
            </div>
          </Panel>

          <Panel title="Live demo">
            {p.previewPrefix ? (
              <div className="mb-3 flex items-center justify-between gap-3 text-sm">
                <a href={`/demo/${p.slug}/${p.previewEntry}`} target="_blank" className="font-semibold text-accent hover:underline">Open hosted demo</a>
                <ConfirmButton onConfirm={removeDemoBundle.bind(null, p.id)}>Remove bundle</ConfirmButton>
              </div>
            ) : p.demoUrl ? <p className="mb-3 text-sm">Using external demo: <a className="text-accent underline" href={p.demoUrl} target="_blank" rel="noreferrer">{p.demoUrl}</a></p>
              : <p className="mb-3 text-sm text-hot">No live demo yet.</p>}
            <Uploader kind="demo" productId={p.id} accept=".zip,application/zip" label="Upload a demo bundle — a ZIP of static files with an index.html" />
            <p className="mt-2 text-xs text-ink-3">Demos run in a locked-down sandbox: they can run scripts but can&apos;t read the store&apos;s cookies or act as the shopper.</p>
          </Panel>

          <Panel title="Code preview">
            <p className="mb-3 text-sm text-ink-2">Short snippets shoppers can read before buying (the &ldquo;Code&rdquo; tab).</p>
            <div className="space-y-3">
              {samples.map((s) => (
                <details key={s.id} className="rounded-xl bg-surface-2 p-3">
                  <summary className="cursor-pointer font-mono text-sm">{s.filename}</summary>
                  <div className="mt-3">
                    <ActionForm action={saveCodeSample.bind(null, p.id, s.id)}>
                      <div className="grid grid-cols-2 gap-2"><input name="filename" defaultValue={s.filename} className="input h-9" aria-label="File name" /><input name="language" defaultValue={s.language} className="input h-9" aria-label="Language" /></div>
                      <textarea name="code" defaultValue={s.code} rows={8} className="input font-mono text-xs" aria-label="Code" />
                    </ActionForm>
                    <div className="mt-2"><ConfirmButton onConfirm={deleteCodeSample.bind(null, s.id)}>Delete snippet</ConfirmButton></div>
                  </div>
                </details>
              ))}
              <details className="rounded-xl p-3 hairline">
                <summary className="cursor-pointer text-sm font-semibold">Add a snippet</summary>
                <div className="mt-3"><ActionForm action={saveCodeSample.bind(null, p.id, null)} submit="Add snippet" resetOnOk>
                  <div className="grid grid-cols-2 gap-2"><input name="filename" placeholder="index.html" required className="input h-9" aria-label="File name" /><input name="language" placeholder="html" className="input h-9" aria-label="Language" /></div>
                  <textarea name="code" rows={8} required className="input font-mono text-xs" aria-label="Code" />
                </ActionForm></div>
              </details>
            </div>
          </Panel>
        </div>
      </div>
    </>
  );
}
