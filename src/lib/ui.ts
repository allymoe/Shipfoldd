/** Presentation helpers shared by server and client components (no server-only imports). */

/** Each category owns one kikoi band colour; the colour marks the category on cards, menus and shelves. */
const CAT_BAND: Record<string, string> = {
  "saas-dashboards": "var(--k1)", "finance-dashboards": "var(--k2)", "crm": "var(--k6)", "business-apps": "var(--k5)",
  "website-templates": "var(--k4)", "landing-pages": "var(--k5)", "ecommerce": "var(--k3)", "mobile-apps": "var(--k3)",
  "complete-kits": "var(--k2)", "html-css-js": "var(--k4)", "react-components": "var(--k1)", "animated-ui": "var(--k6)",
};
export const catColor = (slug?: string | null) => (slug && CAT_BAND[slug]) || "var(--k1)";

/** Product type → how customers name it. */
export const TYPE_LABEL: Record<string, string> = { template: "Template", component: "Component", app: "App" };
export const TYPE_PLURAL: Record<string, string> = { template: "Templates", component: "Components", app: "Apps" };

/** Category groups for navigation: what a buyer is looking for, then where it lives. */
export const NAV_GROUPS: { title: string; type?: string; slugs: string[] }[] = [
  { title: "Dashboards & apps", slugs: ["saas-dashboards", "finance-dashboards", "crm", "business-apps", "mobile-apps"] },
  { title: "Websites", slugs: ["website-templates", "landing-pages", "ecommerce", "complete-kits"] },
  { title: "Components", slugs: ["react-components", "html-css-js", "animated-ui"] },
];
