import { asc, desc } from "drizzle-orm";
import { db, schema } from "@/db";
import { getSettings } from "@/lib/settings";
import { formatDate } from "@/lib/text";
import { saveSiteSettings, savePage, saveBanner, deleteBanner } from "@/app/actions/admin";
import { PageHead, Panel } from "@/components/admin/parts";
import { ActionForm, ConfirmButton } from "@/components/admin/ui";
import { FaqEditor } from "@/components/admin/FaqEditor";

export const metadata = { title: "Content" };
const PAGES = [["license", "Licence"], ["terms", "Terms of sale"], ["privacy", "Privacy policy"], ["refunds", "Refund policy"], ["about", "About"]];
const dt = (d: Date | null) => (d ? d.toISOString().slice(0, 16) : "");

export default async function Content() {
  const [s, pages, banners] = await Promise.all([getSettings(), db.query.pages.findMany({ orderBy: asc(schema.pages.slug) }), db.query.banners.findMany({ orderBy: desc(schema.banners.createdAt) })]);
  return (
    <>
      <PageHead title="Website content" sub="Everything shoppers read, editable without touching code." />
      <div className="grid gap-6 xl:grid-cols-2">
        <Panel title="Home page">
          <ActionForm action={saveSiteSettings}>
            <input type="hidden" name="section" value="homepage" />
            <div><label className="label" htmlFor="ht">Headline</label><input id="ht" name="heroTitle" defaultValue={s.heroTitle} className="input" /></div>
            <div><label className="label" htmlFor="hs">Intro paragraph</label><textarea id="hs" name="heroSubtitle" defaultValue={s.heroSubtitle} rows={3} className="input" /></div>
            <div><label className="label" htmlFor="tp">Reassurance points (one per line)</label><textarea id="tp" name="trustPoints" defaultValue={s.trustPoints.join("\n")} rows={4} className="input" /></div>
            <div><label className="label" htmlFor="tg">Tagline (browser title & social cards)</label><input id="tg" name="tagline" defaultValue={s.tagline} className="input" /></div>
            <div><label className="label" htmlFor="ds">Site description (search engines & footer)</label><textarea id="ds" name="description" defaultValue={s.description} rows={3} className="input" /></div>
          </ActionForm>
        </Panel>
        <Panel title="Promotional banners">
          <p className="mb-3 text-sm text-ink-2">The newest active banner shows across the top of every page.</p>
          <div className="space-y-3">
            {banners.map((b) => (
              <details key={b.id} className="rounded-xl bg-surface-2 p-3">
                <summary className="cursor-pointer text-sm"><span className={b.active ? "font-semibold" : "text-ink-3"}>{b.text}</span>{b.endsAt && <span className="text-ink-3"> · until {formatDate(b.endsAt)}</span>}</summary>
                <div className="mt-3"><BannerFields action={saveBanner.bind(null, b.id)} b={b} /><div className="mt-2"><ConfirmButton onConfirm={deleteBanner.bind(null, b.id)}>Delete</ConfirmButton></div></div>
              </details>
            ))}
            <details className="rounded-xl p-3 hairline"><summary className="cursor-pointer text-sm font-semibold">New banner</summary><div className="mt-3"><BannerFields action={saveBanner.bind(null, null)} /></div></details>
          </div>
        </Panel>
        <Panel title="Frequently asked questions"><FaqEditor action={saveSiteSettings} faq={s.faq} /></Panel>
        <Panel title="Pages">
          <div className="space-y-3">
            {PAGES.map(([slug, label]) => {
              const p = pages.find((x) => x.slug === slug);
              return (
                <details key={slug} className="rounded-xl bg-surface-2 p-3">
                  <summary className="cursor-pointer text-sm font-semibold">{label} <span className="font-normal text-ink-3">/{slug}{p ? ` · updated ${formatDate(p.updatedAt)}` : " · not created"}</span></summary>
                  <div className="mt-3"><ActionForm action={savePage.bind(null, slug)}>
                    <input name="title" defaultValue={p?.title ?? label} className="input" aria-label="Title" />
                    <textarea name="body" defaultValue={p?.body ?? ""} rows={14} className="input font-mono text-sm" aria-label="Body (Markdown)" />
                  </ActionForm></div>
                </details>
              );
            })}
          </div>
        </Panel>
      </div>
    </>
  );
}

function BannerFields({ action, b }: { action: Parameters<typeof ActionForm>[0]["action"]; b?: typeof schema.banners.$inferSelect }) {
  return (
    <ActionForm action={action} resetOnOk={!b}>
      <input name="text" defaultValue={b?.text} required placeholder="Launch week: 25% off everything with code LAUNCH25" className="input" aria-label="Banner text" />
      <input name="link" defaultValue={b?.link ?? ""} placeholder="/collections (optional)" className="input" aria-label="Link" />
      <div className="grid grid-cols-2 gap-2"><input name="startsAt" type="datetime-local" defaultValue={dt(b?.startsAt ?? null)} className="input" aria-label="Starts" /><input name="endsAt" type="datetime-local" defaultValue={dt(b?.endsAt ?? null)} className="input" aria-label="Ends" /></div>
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="active" defaultChecked={b?.active ?? true} className="accent-[var(--accent)]" />Active</label>
    </ActionForm>
  );
}
