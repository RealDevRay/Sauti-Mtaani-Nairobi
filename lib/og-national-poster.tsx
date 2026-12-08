import type { OgLeaderRow } from "./og-national-leaderboard";

/**
 * Satori / @vercel/og: each dimension ≤ 1200px.
 * WhatsApp: 1080px-wide portrait/square PNG renders clearly in chat and status.
 */
export const POSTER_MAX_DIM = 1200;
export const POSTER_WIDTH = 1080;

export function posterDimensions(top: number): { width: number; height: number } {
  // 1:1 for Top 10 (group-friendly); taller portrait for Top 20 within the renderer cap.
  const height = top <= 10 ? 1080 : 1200;
  return { width: POSTER_WIDTH, height };
}

function CompactRow({ r, size }: { r: OgLeaderRow; size: "sm" | "md" }) {
  const rankSize = size === "sm" ? 26 : 30;
  const nameSize = size === "sm" ? 13 : 15;
  const pctSize = size === "sm" ? 15 : 17;
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: 8,
        padding: size === "sm" ? "4px 8px" : "5px 9px",
        borderRadius: 8,
        background: "rgba(255,255,255,0.94)",
        border: "1px solid #E2E8F0",
      }}
    >
      <div
        style={{
          width: rankSize,
          height: rankSize,
          borderRadius: 6,
          background: "#0A2342",
          color: "#F5F0E8",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontSize: size === "sm" ? 12 : 14,
          fontWeight: 800,
          flexShrink: 0,
        }}
      >
        {r.rank}
      </div>
      <div style={{ display: "flex", flexDirection: "column", flex: 1, minWidth: 0 }}>
        <span style={{ fontSize: nameSize, fontWeight: 700, color: "#0A2342" }}>{r.name}</span>
        <span style={{ fontSize: size === "sm" ? 10 : 11, color: "#64748B" }}>{r.county}</span>
      </div>
      <span style={{ fontSize: pctSize, fontWeight: 800, color: "#DC2626", flexShrink: 0 }}>{r.pct}</span>
    </div>
  );
}

export function OgNationalPosterLayout({
  top,
  rows,
  asOfDate,
}: {
  top: number;
  rows: OgLeaderRow[];
  asOfDate: string;
}) {
  const size = top <= 10 ? "md" : "sm";
  const mid = Math.ceil(rows.length / 2);
  const left = rows.slice(0, mid);
  const right = rows.slice(mid);
  const portrait = top > 10;

  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        background: "#F5F0E8",
        color: "#0A2342",
        fontFamily: "sans-serif",
        padding: portrait ? "32px 36px" : "28px 32px",
      }}
    >
      <div>
        <div style={{ fontSize: 16, fontWeight: 700, letterSpacing: 3, color: "#F97316" }}>SAUTI MTAANI</div>
        <div style={{ fontSize: portrait ? 24 : 22, fontWeight: 800, marginTop: 4, lineHeight: 1.12 }}>
          Women Representatives Performance Rankings 2026
        </div>
        <div style={{ fontSize: 14, marginTop: 4, color: "#475569" }}>
          Top {top} · Positive approval % · Citizen poll
        </div>
      </div>

      <div
        style={{
          display: "flex",
          flex: 1,
          gap: 10,
          marginTop: portrait ? 14 : 12,
          minHeight: 0,
        }}
      >
        {[left, right].map((col, i) => (
          <div key={i} style={{ flex: 1, display: "flex", flexDirection: "column", gap: portrait ? 4 : 5 }}>
            {col.map((r) => (
              <CompactRow key={`${r.rank}-${r.name}`} r={r} size={size} />
            ))}
          </div>
        ))}
      </div>

      <div
        style={{
          fontSize: 11,
          color: "#64748B",
          marginTop: 10,
          display: "flex",
          flexDirection: "column",
          gap: 4,
        }}
      >
        <span style={{ fontWeight: 600, color: "#0A2342" }}>WhatsApp-ready · 1080px PNG · sautimtaani.site</span>
        <span style={{ display: "flex", justifyContent: "space-between" }}>
          <span>Voluntary online poll — not an official election</span>
          <span>{asOfDate}</span>
        </span>
      </div>
    </div>
  );
}