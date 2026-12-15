import { useState } from "react";
import { PricingCalculator, type PriceConfig } from "./PricingCalculator";

const config: PriceConfig = {
  seatTiers: [{ upTo: 10, price: 12 }, { upTo: 50, price: 9 }, { upTo: 100000, price: 6 }],
  storagePerGb: 0.05, includedGb: 50,
  addOns: [{ id: "sso", label: "Single sign-on", price: 40 }, { id: "audit", label: "Audit log", price: 25 }, { id: "support", label: "Priority support", price: 60 }],
  annualDiscount: 0.2, kesRate: 129,
};
export default function App() {
  const [out, setOut] = useState("");
  return <div style={{ display: "grid", gap: 12, justifyItems: "center" }}><PricingCalculator config={config} onCheckout={(q) => setOut("Quote saved: " + q.seats + " seats, " + q.currency)} /><p className="pc-out" id="out">{out}</p></div>;
}
