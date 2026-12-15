import { useMemo, useState } from "react";

export type PriceConfig = { seatTiers: { upTo: number; price: number }[]; storagePerGb: number; includedGb: number; addOns: { id: string; label: string; price: number }[]; annualDiscount: number; kesRate: number };
export type Quote = { seats: number; gb: number; addOns: string[]; annual: boolean; currency: "USD" | "KES"; monthly: number };

function seatCost(n: number, tiers: PriceConfig["seatTiers"]) {
  let left = n, prev = 0, total = 0;
  for (const t of tiers) { const inTier = Math.min(left, t.upTo - prev); if (inTier <= 0) break; total += inTier * t.price; left -= inTier; prev = t.upTo; }
  return total;
}

export function PricingCalculator({ config, onCheckout }: { config: PriceConfig; onCheckout?: (q: Quote) => void }) {
  const [seats, setSeats] = useState(10);
  const [gb, setGb] = useState(50);
  const [addOns, setAddOns] = useState<string[]>([]);
  const [annual, setAnnual] = useState(false);
  const [currency, setCurrency] = useState<"USD" | "KES">("USD");

  const lines = useMemo(() => {
    const l: [string, number][] = [["Seats (" + seats + ")", seatCost(seats, config.seatTiers)], ["Extra storage (" + Math.max(0, gb - config.includedGb) + " GB)", Math.max(0, gb - config.includedGb) * config.storagePerGb]];
    config.addOns.filter((a) => addOns.includes(a.id)).forEach((a) => l.push([a.label, a.price]));
    if (annual) l.push(["Annual discount (" + config.annualDiscount * 100 + "%)", -l.reduce((s, x) => s + x[1], 0) * config.annualDiscount]);
    return l;
  }, [seats, gb, addOns, annual, config]);
  const monthly = lines.reduce((s, x) => s + x[1], 0);
  const fx = currency === "KES" ? config.kesRate : 1;
  const money = (n: number) => new Intl.NumberFormat("en", { style: "currency", currency, maximumFractionDigits: currency === "KES" ? 0 : 2 }).format(n * fx);

  return (
    <div className="pcalc">
      <div className="pc-controls">
        <div className="pc-switches">
          <div className="pc-seg">{[false, true].map((a) => <button key={String(a)} className={annual === a ? "on" : ""} onClick={() => setAnnual(a)}>{a ? "Annual −" + config.annualDiscount * 100 + "%" : "Monthly"}</button>)}</div>
          <div className="pc-seg">{(["USD", "KES"] as const).map((c) => <button key={c} className={currency === c ? "on" : ""} onClick={() => setCurrency(c)}>{c}</button>)}</div>
        </div>
        <label>Team members <b>{seats}</b><input className="pc-seats" type="range" min={1} max={200} value={seats} onChange={(e) => setSeats(Number(e.target.value))} /></label>
        <label>Storage <b>{gb} GB</b><input className="pc-gb" type="range" min={10} max={2000} step={10} value={gb} onChange={(e) => setGb(Number(e.target.value))} /></label>
        <fieldset><legend>Add-ons</legend>{config.addOns.map((a) => (
          <label key={a.id} className="pc-add"><input type="checkbox" checked={addOns.includes(a.id)} onChange={() => setAddOns((x) => (x.includes(a.id) ? x.filter((y) => y !== a.id) : [...x, a.id]))} />{a.label}<span>{money(a.price)}/mo</span></label>
        ))}</fieldset>
      </div>
      <aside className="pc-sum">
        <h3>Your plan</h3>
        <ul>{lines.map(([l, v]) => <li key={l}><span>{l}</span><span>{money(v)}</span></li>)}</ul>
        <p className="pc-total">{money(monthly)}<small> / month</small></p>
        {annual && <p className="pc-year">{money(monthly * 12)} billed yearly</p>}
        <button className="pc-go" onClick={() => onCheckout?.({ seats, gb, addOns, annual, currency, monthly })}>Continue</button>
      </aside>
    </div>
  );
}
