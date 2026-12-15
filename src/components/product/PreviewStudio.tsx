"use client";
import { useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Monitor, Tablet, Smartphone, Maximize2, ExternalLink, RotateCw, ChevronLeft, ChevronRight } from "lucide-react";

type Img = { url: string; alt: string };
type Sample = { filename: string; html: string };
type Tab = "live" | "screens" | "video" | "code";

const DEVICES = [
  { id: "desktop", label: "Desktop", icon: Monitor, width: "100%" },
  { id: "tablet", label: "Tablet", icon: Tablet, width: "820px" },
  { id: "mobile", label: "Phone", icon: Smartphone, width: "390px" },
] as const;

export function PreviewStudio({ name, slug, previewUrl, images, video, poster, samples }: {
  name: string; slug: string; previewUrl: string | null; images: Img[]; video: string | null; poster: string | null; samples: Sample[];
}) {
  const tabs: { id: Tab; label: string }[] = [
    ...(previewUrl ? [{ id: "live" as const, label: "Live demo" }] : []),
    ...(images.length ? [{ id: "screens" as const, label: `Screenshots (${images.length})` }] : []),
    ...(video ? [{ id: "video" as const, label: "Video" }] : []),
    ...(samples.length ? [{ id: "code" as const, label: "Code" }] : []),
  ];
  const [tab, setTab] = useState<Tab>(tabs[0]?.id ?? "screens");
  const [device, setDevice] = useState<(typeof DEVICES)[number]["id"]>("desktop");
  const [shot, setShot] = useState(0);
  const [file, setFile] = useState(0);
  const [reloadKey, setReloadKey] = useState(0);
  const frameWrap = useRef<HTMLDivElement>(null);
  const width = DEVICES.find((d) => d.id === device)!.width;

  const fullscreen = () => frameWrap.current?.requestFullscreen?.().catch(() => window.open(`/preview/${slug}`, "_blank"));

  return (
    <div className="overflow-hidden rounded-[20px] bg-surface hairline">
      <div className="flex flex-wrap items-center gap-2 border-b border-line p-2">
        <div className="flex gap-1 overflow-x-auto scrollbar-none" role="tablist" aria-label="Preview">
          {tabs.map((t) => (
            <button key={t.id} role="tab" aria-selected={tab === t.id} onClick={() => setTab(t.id)}
              className={`whitespace-nowrap rounded-full px-3.5 py-1.5 text-sm font-medium ${tab === t.id ? "bg-ink text-bg" : "text-ink-2 hover:bg-surface-2"}`}>{t.label}</button>
          ))}
        </div>
        {tab === "live" && previewUrl && (
          <div className="ml-auto flex items-center gap-1">
            {DEVICES.map((d) => (
              <button key={d.id} onClick={() => setDevice(d.id)} aria-label={`${d.label} width`} aria-pressed={device === d.id}
                className={`grid h-8 w-8 place-items-center rounded-full ${device === d.id ? "bg-accent-soft text-accent" : "text-ink-3 hover:bg-surface-2"}`}><d.icon size={16} /></button>
            ))}
            <span className="mx-1 h-5 w-px bg-line" />
            <button onClick={() => setReloadKey((k) => k + 1)} aria-label="Reload demo" className="grid h-8 w-8 place-items-center rounded-full text-ink-3 hover:bg-surface-2"><RotateCw size={15} /></button>
            <button onClick={fullscreen} aria-label="Full screen" className="grid h-8 w-8 place-items-center rounded-full text-ink-3 hover:bg-surface-2"><Maximize2 size={15} /></button>
            <a href={`/preview/${slug}`} target="_blank" rel="noopener" aria-label="Open demo in a new tab" className="grid h-8 w-8 place-items-center rounded-full text-ink-3 hover:bg-surface-2"><ExternalLink size={15} /></a>
          </div>
        )}
      </div>

      <div className="relative bg-surface-2">
        {tab === "live" && previewUrl && (
          <div ref={frameWrap} className="flex h-[min(72vh,680px)] justify-center bg-surface-2 p-0 [&:fullscreen]:h-screen">
            <motion.div layout transition={{ type: "spring", stiffness: 300, damping: 34 }} style={{ width, maxWidth: "100%" }}
              className={`h-full overflow-hidden bg-white ${device !== "desktop" ? "my-3 rounded-[22px] shadow-2xl ring-8 ring-ink/90" : ""}`}>
              <iframe key={reloadKey} src={previewUrl} title={`${name} live demo`} sandbox="allow-scripts allow-forms allow-popups allow-modals"
                className="h-full w-full border-0" loading="lazy" />
            </motion.div>
          </div>
        )}

        {tab === "screens" && images.length > 0 && (
          <div className="relative">
            <AnimatePresence mode="wait">
              <motion.img key={images[shot].url} src={images[shot].url} alt={images[shot].alt || `${name} screenshot ${shot + 1}`}
                initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}
                className="aspect-[16/10] w-full object-cover object-top" />
            </AnimatePresence>
            {images.length > 1 && (
              <>
                <button onClick={() => setShot((s) => (s - 1 + images.length) % images.length)} aria-label="Previous screenshot" className="absolute left-3 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-full bg-surface/90 shadow"><ChevronLeft size={18} /></button>
                <button onClick={() => setShot((s) => (s + 1) % images.length)} aria-label="Next screenshot" className="absolute right-3 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-full bg-surface/90 shadow"><ChevronRight size={18} /></button>
                <div className="flex gap-2 overflow-x-auto border-t border-line bg-surface p-2 scrollbar-none">
                  {images.map((im, i) => (
                    <button key={im.url} onClick={() => setShot(i)} aria-label={`Screenshot ${i + 1}`} className={`h-14 w-24 shrink-0 overflow-hidden rounded-lg ${i === shot ? "ring-2 ring-accent" : "opacity-70 hover:opacity-100"}`}>
                      <img src={im.url} alt="" className="h-full w-full object-cover object-top" />
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>
        )}

        {tab === "video" && video && (
          <video src={video} poster={poster ?? undefined} controls playsInline className="aspect-[16/10] w-full bg-black" />
        )}

        {tab === "code" && samples.length > 0 && (
          <div className="code-view bg-[#10131b] text-[#e6e9f2]">
            <div className="flex gap-1 overflow-x-auto border-b border-white/10 px-2 pt-2 scrollbar-none">
              {samples.map((s, i) => (
                <button key={s.filename} onClick={() => setFile(i)} className={`rounded-t-lg px-3 py-1.5 font-mono text-xs ${i === file ? "bg-white/10 text-white" : "text-white/50 hover:text-white"}`}>{s.filename}</button>
              ))}
            </div>
            <pre className="h-[min(60vh,560px)] overflow-auto p-4 font-mono text-[12.5px] leading-relaxed"><code dangerouslySetInnerHTML={{ __html: samples[file].html }} /></pre>
          </div>
        )}
      </div>
    </div>
  );
}
