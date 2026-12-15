import type { Metadata } from "next";
import { getSettings } from "@/lib/settings";
import { JsonLd } from "@/components/site/JsonLd";
import { InquiryForm } from "@/components/product/InquiryForm";

export const metadata: Metadata = { title: "Frequently asked questions", alternates: { canonical: "/faq" } };

export default async function FaqPage() {
  const s = await getSettings();
  return (
    <div className="mx-auto max-w-3xl px-4 pt-12 sm:px-6">
      <JsonLd data={{ "@context": "https://schema.org", "@type": "FAQPage", mainEntity: s.faq.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })) }} />
      <h1 className="font-display text-4xl font-bold sm:text-5xl">Questions, answered</h1>
      <div className="mt-8 divide-y divide-line rounded-2xl bg-surface hairline">
        {s.faq.map((f) => (
          <details key={f.q} className="group p-5 [&_summary::-webkit-details-marker]:hidden">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold">{f.q}<span className="text-xl text-ink-3 transition-transform group-open:rotate-45">+</span></summary>
            <p className="mt-3 leading-relaxed text-ink-2">{f.a}</p>
          </details>
        ))}
      </div>
      <section className="mt-12 card p-6">
        <h2 className="text-xl font-semibold">Still wondering about something?</h2>
        <p className="mb-5 mt-1 text-ink-2">Send us a message and we&apos;ll reply by e-mail.</p>
        <InquiryForm />
      </section>
    </div>
  );
}
