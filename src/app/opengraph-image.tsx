import { ImageResponse } from "next/og";
import { getSettings } from "@/lib/settings";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "Shipfold";
export const dynamic = "force-dynamic";

export default async function OgImage() {
  const s = await getSettings();
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: 80, background: "#141821", color: "#eef1f7" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
          <div style={{ width: 64, height: 64, borderRadius: 12, background: "#eef1f7", display: "flex", alignItems: "flex-end", justifyContent: "flex-end" }}>
            <div style={{ width: 26, height: 26, background: "#3442f0", borderTopLeftRadius: 6 }} />
          </div>
          <div style={{ fontSize: 44, fontWeight: 700 }}>{s.siteName}</div>
        </div>
        <div style={{ fontSize: 72, fontWeight: 700, lineHeight: 1.05, maxWidth: 950 }}>{s.heroTitle}</div>
        <div style={{ fontSize: 30, color: "#a3abbd" }}>{s.tagline}</div>
      </div>
    ),
    size,
  );
}
