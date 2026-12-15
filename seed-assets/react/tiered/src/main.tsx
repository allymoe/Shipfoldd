import { createRoot } from "react-dom/client";
import { PricingTable } from "./PricingTable";
import "./styles.css";

createRoot(document.getElementById("root")!).render(
  <main className="page">
    <h1>Simple pricing that grows with you</h1>
    <p>Start free. Upgrade when your team does.</p>
    <PricingTable plans={[
      { name: "Starter", monthly: 0, blurb: "For trying things out", cta: "Start free", features: ["1 project", "Community support", "Basic analytics"] },
      { name: "Team", monthly: 29, blurb: "For growing teams", cta: "Start 14-day trial", highlight: true, features: ["Unlimited projects", "10 seats included", "Priority e-mail support", "Advanced analytics"] },
      { name: "Business", monthly: 99, blurb: "For larger organisations", cta: "Talk to sales", features: ["Everything in Team", "SAML single sign-on", "Audit log", "99.9% uptime SLA"] },
    ]} />
  </main>,
);
