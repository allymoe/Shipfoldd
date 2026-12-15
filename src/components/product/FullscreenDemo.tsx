"use client";
import { useState, useTransition } from "react";
import Link from "next/link";
import { motion } from "motion/react";
import { ArrowLeft, Monitor, Tablet, Smartphone } from "lucide-react";
import { buyNow } from "@/app/actions/store";

const W = { desktop: "100%", tablet: "820px", mobile: "390px" } as const;

export function FullscreenDemo({ name, slug, id, previewUrl, price }: { name: string; slug: string; id: string; previewUrl: string; price: string }) {
  const [d, setD] = useState<keyof typeof W>("desktop");
  const [pending, start] = useTransition();
  return (
    <div className="flex h-dvh flex-col bg-[#0d1017] text-white">
      <div className="flex h-14 shrink-0 items-center gap-3 px-3 sm:px-5">
        <Link href={`/products/${slug}`} className="flex items-center gap-2 rounded-full px-3 py-1.5 text-sm text-white/80 hover:bg-white/10 hover:text-white"><ArrowLeft size={16} />{name}</Link>
        <div className="mx-auto hidden gap-1 rounded-full bg-white/5 p-1 sm:flex">
          {([["desktop", Monitor], ["tablet", Tablet], ["mobile", Smartphone]] as const).map(([k, Icon]) => (
            <button key={k} onClick={() => setD(k)} aria-pressed={d === k} aria-label={`${k} width`} className={`grid h-8 w-10 place-items-center rounded-full ${d === k ? "bg-white text-[#0d1017]" : "text-white/70 hover:text-white"}`}><Icon size={16} /></button>
          ))}
        </div>
        <button disabled={pending} onClick={() => start(() => buyNow("product", id))} className="btn btn-sm ml-auto bg-[#7c86ff] text-[#0d1017] sm:ml-0">Buy · {price}</button>
      </div>
      <div className="flex min-h-0 flex-1 justify-center px-0 pb-0 sm:px-3 sm:pb-3">
        <motion.div layout style={{ width: W[d], maxWidth: "100%" }} transition={{ type: "spring", stiffness: 300, damping: 34 }} className="h-full overflow-hidden bg-white sm:rounded-xl">
          <iframe src={previewUrl} title={`${name} live demo`} sandbox="allow-scripts allow-forms allow-popups allow-modals" className="h-full w-full border-0" />
        </motion.div>
      </div>
    </div>
  );
}
