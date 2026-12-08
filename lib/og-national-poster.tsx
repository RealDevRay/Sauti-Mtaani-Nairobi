import type { OgLeaderRow } from "./og-national-leaderboard";
import { NATIONAL_PERFORMANCE_POLL_TITLE } from "./national-share";

/** Satori / @vercel/og: each dimension ≤ 1200px. */
export const POSTER_MAX_DIM = 1200;
export const POSTER_WIDTH = 1080;

/** Rows that fit cleanly on a WhatsApp square/portrait card (no portrait photos). */
export function posterListedCount(requestedTop: number): number {
  return requestedTop <= 10 ? 8 : 20;
}

export function posterDimensions(listedCount: number): { width: number; height: number } {
  return { width: POSTER_WIDTH, height: listedCount <= 8 ? 1080 : 1200 };
}

/** Favicon-style SM mark from app/icon.svg (no external image fetch). */
function PosterFaviconMark() {
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        width: 52,
        height: 52,
        borderRadius: 10,
        background: "#0A2342",
      }}
    >
      <div style={{ fontSize: 20, fontWeight: 800, color: "#FFFFFF", letterSpacing: 1 }}>SM</div>
      <div style={{ width: 28, height: 4, borderRadius: 2, background: "#EA580C", marginTop: 4 }} />
    </div>
  );
}

function PosterRow({ r, dense }: { r: OgLeaderRow; dense: boolean }) {
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: dense ? 8 : 12,
        padding: dense ? "6px 10px" : "8px 12px",
        borderRadius: 10,
        background: "#FFFFFF",
        border: "1px solid #E2E8F0",
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          width: dense ? 32 : 36,
          height: dense ? 32 : 36,
          borderRadius: 8,
          background: "#0A2342",
          color: "#F5F0E8",
          fontSize: dense ? 14 : 16,
          fontWeight: 800,
        }}
      >
        {r.rank}
      </div>
      <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>
        <div style={{ fontSize: dense ? 14 : 17, fontWeight: 700, color: "#0A2342" }}>{r.name}</div>
        <div style={{ fontSize: dense ? 11 : 13, color: "#64748B" }}>{r.county}</div>
      </div>
      <div style={{ fontSize: dense ? 16 : 22, fontWeight: 800, color: "#DC2626" }}>{r.pct}</div>
    </div>
  );
}

export function OgNationalPosterLayout({
  listedCount,
  requestedTop,
  rows,
  asOfDate,
  acceptedCount,
}: {
  listedCount: number;
  requestedTop: number;
  rows: OgLeaderRow[];
  asOfDate: string;
  acceptedCount: number;
}) {
  const dense = listedCount > 8;
  const mid = Math.ceil(rows.length / 2);
  const columns = dense ? [rows.slice(0, mid), rows.slice(mid)] : [rows];
  const subtitle =
    requestedTop <= 10 && listedCount < requestedTop
      ? `Top ${listedCount} leaders · names & scores · full rankings online`
      : `Top ${listedCount} · positive approval % · all counties on site`;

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
      }}
    >
      <div
        style={{
          display: "flex",
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "20px 28px",
          background: "#0B2039",
        }}
      >
        <div style={{ display: "flex", flexDirection: "row", alignItems: "center", gap: 12 }}>
          <PosterFaviconMark />
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ display: "flex", flexDirection: "row", alignItems: "center", gap: 8 }}>
              <div style={{ fontSize: 20, fontWeight: 800, color: "#FFFFFF", letterSpacing: 1 }}>SAUTI MTAANI</div>
              <div style={{ fontSize: 20, fontWeight: 800, color: "#F97316", letterSpacing: 1 }}>NAIROBI</div>
            </div>
            <div style={{ fontSize: 12, color: "#F5F0E8", marginTop: 2 }}>Citizen poll · Women Representatives 2026</div>
          </div>
        </div>
        <div
          style={{
            display: "flex",
            padding: "6px 12px",
            borderRadius: 6,
            border: "2px solid #EA580C",
            color: "#FDBA74",
            fontSize: 12,
            fontWeight: 700,
          }}
        >
          LIVE RANKINGS
        </div>
      </div>

      <div style={{ display: "flex", flexDirection: "column", flex: 1, padding: "20px 28px 24px" }}>
        <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
          <div style={{ fontSize: 14, fontWeight: 600, color: "#EA580C", letterSpacing: 1 }}>{subtitle}</div>
          <div style={{ fontSize: dense ? 24 : 26, fontWeight: 800, lineHeight: 1.12, color: "#0A2342" }}>
            {NATIONAL_PERFORMANCE_POLL_TITLE}
          </div>
        </div>

        <div
          style={{
            display: "flex",
            flexDirection: dense ? "row" : "column",
            flex: 1,
            gap: 10,
            marginTop: 14,
          }}
        >
          {columns.map((col, colIndex) => (
            <div
              key={`col-${colIndex}`}
              style={{ display: "flex", flex: 1, flexDirection: "column", gap: dense ? 5 : 7 }}
            >
              {col.map((r) => (
                <PosterRow key={`${r.rank}-${r.name}`} r={r} dense={dense} />
              ))}
            </div>
          ))}
        </div>

        <div
          style={{
            display: "flex",
            flexDirection: "row",
            justifyContent: "space-between",
            alignItems: "center",
            paddingTop: 14,
            marginTop: 10,
            borderTop: "1px solid #E2E8F0",
            fontSize: 12,
            color: "#64748B",
          }}
        >
          <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
            <div>
              {acceptedCount > 0
                ? `${acceptedCount.toLocaleString()} citizen ratings · ${asOfDate}`
                : `Live rankings · ${asOfDate}`}
            </div>
            <div>Voluntary poll — not an official election</div>
          </div>
          <div style={{ display: "flex", fontWeight: 700, color: "#EA580C" }}>sautimtaani.site</div>
        </div>
      </div>
    </div>
  );
}