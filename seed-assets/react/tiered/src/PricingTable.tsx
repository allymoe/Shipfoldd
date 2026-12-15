import { useState } from "react";

export type Plan = { name: string; monthly: number; blurb: string; features: string[]; highlight?: boolean; cta: string };

const fmt = (n: number, currency: string) =>
  new Intl.NumberFormat(currency === "KES" ? "en-KE" : "en-US", { style: "currency", currency, maximumFractionDigits: 0 }).format(n);

/** Pricing table with a monthly/yearly switch, currency switch and an animated price change. */
export function PricingTable({ plans, yearlyDiscount = 0.2, currencies = { USD: 1, KES: 129 } }: {
  plans: Plan[]; yearlyDiscount?: number; currencies?: Record<string, number>;
}) {
  const [yearly, setYearly] = useState(true);
  const [cur, setCur] = useState(Object.keys(currencies)[0]);
  return (
    <section className="tp">
      <div className="tp-controls">
        <div className="tp-switch" role="radiogroup" aria-label="Billing period">
          <button role="radio" aria-checked={!yearly} className={!yearly ? "on" : ""} onClick={() => setYearly(false)}>Monthly</button>
          <button role="radio" aria-checked={yearly} className={yearly ? "on" : ""} onClick={() => setYearly(true)}>Yearly <em>−{Math.round(yearlyDiscount * 100)}%</em></button>
          <span className="tp-thumb" style={{ transform: `translateX(${yearly ? 100 : 0}%)` }} />
        </div>
        <select aria-label="Currency" value={cur} onChange={(e) => setCur(e.target.value)}>{Object.keys(currencies).map((c) => <option key={c}>{c}</option>)}</select>
      </div>
      <div className="tp-grid">
        {plans.map((p) => {
          const price = p.monthly * (yearly ? 1 - yearlyDiscount : 1) * currencies[cur];
          return (
            <article key={p.name} className={`tp-card${p.highlight ? " hi" : ""}`}>
              {p.highlight && <span className="tp-badge">Most popular</span>}
              <h3>{p.name}</h3>
              <p className="tp-blurb">{p.blurb}</p>
              <p className="tp-price"><b key={`${yearly}-${cur}`}>{p.monthly === 0 ? "Free" : fmt(price, cur)}</b>{p.monthly > 0 && <span>/ month{yearly ? ", billed yearly" : ""}</span>}</p>
              <button className="tp-cta">{p.cta}</button>
              <ul>{p.features.map((f) => <li key={f}>{f}</li>)}</ul>
            </article>
          );
        })}
      </div>
    </section>
  );
}
