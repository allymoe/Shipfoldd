import { useEffect, useRef, useState } from "react";

export type Photo = { src: string; alt: string; caption?: string };

export function Lightbox({ images }: { images: Photo[] }) {
  const [index, setIndex] = useState<number | null>(null);
  const opener = useRef<HTMLButtonElement | null>(null);
  const x0 = useRef<number | null>(null);
  const go = (d: number) => setIndex((i) => (i === null ? i : (i + d + images.length) % images.length));
  const close = () => { setIndex(null); setTimeout(() => opener.current?.focus(), 0); };
  useEffect(() => {
    if (index === null) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "ArrowRight") go(1); if (e.key === "ArrowLeft") go(-1); if (e.key === "Escape") close(); };
    window.addEventListener("keydown", onKey); document.body.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", onKey); document.body.style.overflow = ""; };
  }, [index]);

  return (
    <>
      <div className="lb-grid">
        {images.map((im, i) => (
          <button key={im.src} className="lb-thumb" onClick={(e) => { opener.current = e.currentTarget; setIndex(i); }} aria-label={"Open " + im.alt}>
            <img src={im.src} alt={im.alt} loading="lazy" />
          </button>
        ))}
      </div>
      {index !== null && (
        <div className="lb-modal" role="dialog" aria-modal="true" aria-label={images[index].alt}
          onPointerDown={(e) => (x0.current = e.clientX)} onPointerUp={(e) => { if (x0.current !== null && Math.abs(e.clientX - x0.current) > 50) go(e.clientX < x0.current ? 1 : -1); x0.current = null; }}>
          <button className="lb-close" onClick={close} aria-label="Close">✕</button>
          <button className="lb-nav prev" onClick={() => go(-1)} aria-label="Previous photo">‹</button>
          <figure><img key={index} src={images[index].src} alt={images[index].alt} /><figcaption>{images[index].caption ?? images[index].alt}<span className="lb-count">{index + 1} / {images.length}</span></figcaption></figure>
          <button className="lb-nav next" onClick={() => go(1)} aria-label="Next photo">›</button>
          <div className="lb-strip">{images.map((im, i) => <button key={im.src} className={i === index ? "on" : ""} onClick={() => setIndex(i)} aria-label={"Show " + im.alt}><img src={im.src} alt="" /></button>)}</div>
        </div>
      )}
    </>
  );
}
