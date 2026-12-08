import type { OgLeaderRow } from "./og-national-leaderboard";

/**
 * Satori / @vercel/og: each dimension ≤ 1200px.
 * WhatsApp: 1080px-wide portrait/square PNG renders clearly in chat and status.
 */
export const POSTER_MAX_DIM = 1200;
export const POSTER_WIDTH = 1080;

export function posterDimensions(top: number): { width: number; height: number } {
  const height = top <= 10 ? 1080 : 1200;
  return { width: POSTER_WIDTH, height };
}

function CompactRow({ r, compact }: { r: OgLeaderRow; compact: boolean }) {
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: 8,
        padding: compact ? "4px 8px" : "6px 10px",
        borderRadius: 8,
        background: "#FFFFFF",
        border: "1px solid #E2E8F0",
      }}
    >
      <div
        style={{
          width: compact ? 26 : 30,
          height: compact ? 26 : 30,
          borderRadius: 6,
          background: "#0A2342",
          color: "#F5F0E8",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontSize: compact ? 12 : 14,
          fontWeight: 800,
        }}
      >
        {r.rank}
      </div>
      <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>
        <div style={{ fontSize: compact ? 13 : 15, fontWeight: 700, color: "#0A2342" }}>{r.name}</div>
        <div style={{ fontSize: compact ? 10 : 11, color: "#64748B" }}>{r.county}</div>
      </div>
      <div style={{ fontSize: compact ? 15 : 17, fontWeight: 800, color: "#DC2626" }}>{r.pct}</div>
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
  const compact = top > 10;
  const mid = Math.ceil(rows.length / 2);
  const columns = [rows.slice(0, mid), rows.slice(mid)];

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
        padding: compact ? "28px 32px" : "24px 28px",
      }}
    >
      <div style={{ display: "flex", flexDirection: "column" }}>
        <div style={{ fontSize: 16, fontWeight: 700, letterSpacing: 3, color: "#F97316" }}>SAUTI MTAANI</div>
        <div style={{ fontSize: compact ? 22 : 20, fontWeight: 800, marginTop: 4, lineHeight: 1.12 }}>
          Women Representatives Performance Rankings 2026
        </div>
        <div style={{ fontSize: 13, marginTop: 4, color: "#475569" }}>
          Top {top} · Positive approval % · Citizen poll
        </div>
      </div>

      <div style={{ display: "flex", flex: 1, flexDirection: "row", gap: 10, marginTop: 12 }}>
        {columns.map((col, colIndex) => (
          <div
            key={`col-${colIndex}`}
            style={{ display: "flex", flex: 1, flexDirection: "column", gap: compact ? 4 : 5 }}
          >
            {col.map((r) => (
              <CompactRow key={`${r.rank}-${r.name}`} r={r} compact={compact} />
            ))}
          </div>
        ))}
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 4, marginTop: 10, fontSize: 11, color: "#64748B" }}>
        <div style={{ fontWeight: 600, color: "#0A2342" }}>WhatsApp-ready · 1080px PNG · sautimtaani.site</div>
        <div style={{ display: "flex", flexDirection: "row", justifyContent: "space-between" }}>
          <div>Voluntary online poll — not an official election</div>
          <div>{asOfDate}</div>
        </div>
      </div>
    </div>
  );
}