"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard, Package, FolderTree, Layers, Percent, Receipt, Users, Download, BarChart3, Star, MessageSquare, Mail, Send, FileText, Settings, ScrollText } from "lucide-react";

const GROUPS = [
  { title: "", items: [["/admin", "Overview", LayoutDashboard], ["/admin/analytics", "Analytics", BarChart3]] },
  { title: "Catalogue", items: [["/admin/products", "Products", Package], ["/admin/categories", "Categories", FolderTree], ["/admin/collections", "Collections", Layers], ["/admin/discounts", "Discounts", Percent]] },
  { title: "Sales", items: [["/admin/orders", "Orders & refunds", Receipt], ["/admin/customers", "Customers", Users], ["/admin/downloads", "Downloads", Download]] },
  { title: "Engagement", items: [["/admin/reviews", "Reviews", Star], ["/admin/inquiries", "Messages", MessageSquare], ["/admin/subscribers", "Subscribers", Mail], ["/admin/notifications", "Notifications", Send]] },
  { title: "Site", items: [["/admin/content", "Content", FileText], ["/admin/settings", "Settings", Settings], ["/admin/audit", "Audit log", ScrollText]] },
] as const;

export function AdminNav({ badges }: { badges: Record<string, number> }) {
  const path = usePathname();
  return (
    <nav aria-label="Admin" className="space-y-5">
      {GROUPS.map((g) => (
        <div key={g.title}>
          {g.title && <p className="mb-1 px-3 text-xs font-semibold text-ink-3">{g.title}</p>}
          <ul className="space-y-0.5">
            {g.items.map(([href, label, Icon]) => {
              const active = href === "/admin" ? path === href : path.startsWith(href);
              return (
                <li key={href}><Link href={href} aria-current={active ? "page" : undefined}
                  className={`flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium ${active ? "bg-ink text-bg" : "text-ink-2 hover:bg-surface hover:text-ink"}`}>
                  <Icon size={16} />{label}
                  {badges[href] ? <span className="ml-auto rounded-full bg-hot px-1.5 text-[11px] font-bold text-white">{badges[href]}</span> : null}
                </Link></li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}
