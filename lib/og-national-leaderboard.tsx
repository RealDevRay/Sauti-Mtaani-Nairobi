import { formatApprovalPct, orderRankedCounties } from "./national-approval";

export type OgLeaderRow = {
  rank: number;
  name: string;
  county: string;
  countyCode?: string;
  pct: string;
  approvalPct: number;
  ratingCount: number;
  positiveCount?: number;
  countySlug?: string;
  /** Absolute URL for OG/Satori (local WebP or approved KEWOPA source). */
  portraitUrl?: string;
};

export function OgNationalLeaderboardLayout({
  title,
  subtitle,
  rows,
  footer,
}: {
  title: string;
  subtitle: string;
  rows: OgLeaderRow[];
  footer: string;
}) {
  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        padding: "48px 56px",
        background: "#0B2039",
        color: "#F5F0E8",
        fontFamily: "sans-serif",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <span style={{ fontSize: 26, fontWeight: 800, color: "#FFFFFF", letterSpacing: 2 }}>SAUTI MTAANI</span>
          <span style={{ fontSize: 26, fontWeight: 800, color: "#EA580C", letterSpacing: 2 }}>NAIROBI</span>
        </div>
        <div
          style={{
            padding: "6px 14px",
            borderRadius: 6,
            background: "rgba(16, 185, 129, 0.2)",
            border: "2px solid #10B981",
            color: "#6EE7B7",
            fontSize: 15,
            fontWeight: 700,
          }}
        >
          LIVE RANKINGS
        </div>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 10, flex: 1, marginTop: 20 }}>
        <div style={{ fontSize: 17, fontWeight: 600, color: "#FDBA74", letterSpacing: 1 }}>{subtitle}</div>
        <div style={{ fontSize: 38, fontWeight: 800, lineHeight: 1.12, color: "#FFFFFF", maxWidth: 1000 }}>
          {title}
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 8, marginTop: 8 }}>
          {rows.map((r) => (
            <div
              key={`${r.rank}-${r.name}`}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 14,
                padding: "10px 16px",
                borderRadius: 10,
                background: "rgba(255,255,255,0.07)",
                border: "1px solid rgba(255,255,255,0.15)",
              }}
            >
              <div
                style={{
                  width: 40,
                  height: 40,
                  borderRadius: 8,
                  background: "#EA580C",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: 18,
                  fontWeight: 800,
                }}
              >
                {r.rank}
              </div>
              <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>
                <span style={{ fontSize: 20, fontWeight: 700 }}>{r.name}</span>
                <span style={{ fontSize: 14, color: "#CBD5E1" }}>{r.county}</span>
              </div>
              <span style={{ fontSize: 26, fontWeight: 800, color: "#FFFFFF" }}>{r.pct}</span>
            </div>
          ))}
        </div>
      </div>

      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          paddingTop: 16,
          borderTop: "1px solid rgba(255,255,255,0.15)",
          fontSize: 16,
          color: "#CBD5E1",
        }}
      >
        <span>{footer}</span>
        <span style={{ color: "#EA580C", fontWeight: 700 }}>sautimtaani.site</span>
      </div>
    </div>
  );
}

function toAbsolutePortraitUrl(src: string | undefined, siteOrigin: string): string | undefined {
  if (!src) return undefined;
  try {
    if (src.startsWith("http://") || src.startsWith("https://")) return new URL(src).toString();
    const path = src.startsWith("/") ? src : `/${src}`;
    const encoded =
      path
        .split("/")
        .map((segment) => (segment ? encodeURIComponent(segment) : ""))
        .join("/") || "/";
    return new URL(encoded, siteOrigin.endsWith("/") ? siteOrigin : `${siteOrigin}/`).toString();
  } catch {
    return undefined;
  }
}

/** Same face as the site card — our API converts local WebP (or KEWOPA) to JPEG for Satori. */
function pickOgPosterPortraitUrl(
  countyCode: string | undefined,
  sources: string[] | undefined,
  siteOrigin: string
): string | undefined {
  if (countyCode && /^\d{3}$/.test(countyCode)) {
    const origin = siteOrigin.endsWith("/") ? siteOrigin.slice(0, -1) : siteOrigin;
    return `${origin}/api/og-portrait?code=${countyCode}`;
  }
  if (!sources?.length) return undefined;
  for (const src of sources) {
    const abs = toAbsolutePortraitUrl(src, siteOrigin);
    if (!abs) continue;
    if (/\.webp(\?|#|$)/i.test(abs)) continue;
    return abs;
  }
  return undefined;
}

export function ogRowsFromRanked(
  rows: {
    rank: number | null;
    representativeName: string;
    countyName: string;
    positiveApprovalPct: number | null;
    substantive?: number;
    excellent?: number;
    good?: number;
    countyCode?: string;
    countySlug?: string;
    portraitSources?: string[];
  }[],
  limit: number,
  siteOrigin = "https://www.sautimtaani.site"
): OgLeaderRow[] {
  return orderRankedCounties(rows)
    .slice(0, limit)
    .map((r) => ({
      rank: r.rank,
      name: r.representativeName,
      county: r.countyName,
      countyCode: r.countyCode,
      pct: formatApprovalPct(r.positiveApprovalPct),
      approvalPct: r.positiveApprovalPct,
      ratingCount: r.substantive ?? 0,
      positiveCount: r.excellent == null || r.good == null ? undefined : r.excellent + r.good,
      countySlug: r.countySlug,
      portraitUrl: pickOgPosterPortraitUrl(r.countyCode, r.portraitSources, siteOrigin),
    }));
}
