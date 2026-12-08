import type { OgLeaderRow } from "./og-national-leaderboard";
import { NATIONAL_PERFORMANCE_POLL_TITLE } from "./national-share";

export const POSTER_STORY_WIDTH = 1080;
export const POSTER_STORY_HEIGHT = 1920;
export const POSTER_STORY_HEIGHT_FALLBACK = 1200;
/** Tight canvas for 8 site-style cards (less empty story space). */
export const POSTER_TOP8_HEIGHT = 1520;

export const POSTER_WIDTH = POSTER_STORY_WIDTH;
export const POSTER_MAX_DIM = POSTER_STORY_HEIGHT;

export function posterListedCount(requestedTop: number): number {
  return requestedTop <= 10 ? 8 : 20;
}

export function posterDimensions(
  listedCount: number,
  height?: number
): { width: number; height: number } {
  const h =
    height ??
    (listedCount <= 8 ? POSTER_TOP8_HEIGHT : POSTER_STORY_HEIGHT);
  return { width: POSTER_STORY_WIDTH, height: h };
}

export function posterHeightCandidates(listedCount: number): number[] {
  if (listedCount <= 8) {
    return [POSTER_TOP8_HEIGHT, POSTER_STORY_HEIGHT_FALLBACK];
  }
  return [POSTER_STORY_HEIGHT, POSTER_STORY_HEIGHT_FALLBACK];
}

/** Same proportions as CandidateThumb `ranking` (56×72), scaled for poster. */
const POSTER_PORTRAIT_W = 100;
const POSTER_PORTRAIT_H = 128;

function PosterFaviconMark({ size = 48 }: { size?: number }) {
  const font = size < 42 ? 15 : 18;
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        width: size,
        height: size,
        borderRadius: 10,
        background: "#0A2342",
        flexShrink: 0,
      }}
    >
      <div style={{ display: "flex", fontSize: font, fontWeight: 800, color: "#FFFFFF", letterSpacing: 1 }}>SM</div>
      <div style={{ display: "flex", width: size * 0.54, height: 4, borderRadius: 2, background: "#EA580C", marginTop: 4 }} />
    </div>
  );
}

/** Same structure as NationalRankingCard: portrait | body | %. */
function SiteRankingCard({ r }: { r: OgLeaderRow }) {
  const barPct = Math.min(100, Math.max(0, r.approvalPct));
  const rankLabel = `#${r.rank}`;

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "row",
        alignItems: "flex-start",
        gap: 12,
        padding: "14px 16px",
        borderRadius: 8,
        background: "#FFFFFF",
        border: "1px solid #E2E8F0",
      }}
    >
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 4, flexShrink: 0 }}>
        <div style={{ display: "flex", fontSize: 12, fontWeight: 700, color: "#64748B" }}>{rankLabel}</div>
        {r.portraitUrl ? (
          <div
            style={{
              display: "flex",
              width: POSTER_PORTRAIT_W,
              height: POSTER_PORTRAIT_H,
              borderRadius: 6,
              overflow: "hidden",
              border: "1px solid #E2E8F0",
            }}
          >
            <img
              src={r.portraitUrl}
              alt=""
              width={POSTER_PORTRAIT_W}
              height={POSTER_PORTRAIT_H}
              style={{
                display: "flex",
                width: POSTER_PORTRAIT_W,
                height: POSTER_PORTRAIT_H,
                objectFit: "cover",
              }}
            />
          </div>
        ) : (
          <div
            style={{
              display: "flex",
              width: POSTER_PORTRAIT_W,
              height: POSTER_PORTRAIT_H,
              borderRadius: 6,
              background: "#F1F5F9",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 14,
              fontWeight: 700,
              color: "#64748B",
            }}
          >
            {rankLabel}
          </div>
        )}
      </div>

      <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>
        <div
          style={{
            display: "flex",
            fontSize: 16,
            fontWeight: 700,
            color: "#0A2342",
            lineHeight: 1.25,
          }}
        >
          {r.name}
        </div>
        <div style={{ display: "flex", fontSize: 12, fontWeight: 500, color: "#64748B", marginTop: 2 }}>{r.county}</div>
        <div
          style={{
            display: "flex",
            width: "100%",
            height: 6,
            borderRadius: 2,
            background: "#F1F5F9",
            marginTop: 8,
            overflow: "hidden",
          }}
        >
          <div
            style={{
              display: "flex",
              width: `${barPct}%`,
              height: "100%",
              background: "#0A2342",
            }}
          />
        </div>
        <div style={{ display: "flex", fontSize: 12, color: "#64748B", marginTop: 6 }}>
          {r.ratingCount > 0 ? `${r.ratingCount.toLocaleString()} ratings` : "Awaiting responses"}
        </div>
        <div
          style={{
            display: "flex",
            fontSize: 12,
            fontWeight: 600,
            color: "#0A2342",
            marginTop: 4,
            textDecoration: "underline",
          }}
        >
          County profile
        </div>
      </div>

      <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", flexShrink: 0 }}>
        <div style={{ display: "flex", fontSize: 26, fontWeight: 700, color: "#0A2342", lineHeight: 1 }}>{r.pct}</div>
        <div
          style={{
            display: "flex",
            fontSize: 10,
            fontWeight: 600,
            color: "#64748B",
            letterSpacing: 0.5,
            marginTop: 4,
          }}
        >
          POSITIVE APPROVAL
        </div>
      </div>
    </div>
  );
}

export function OgNationalPosterLayout({
  listedCount,
  rows,
  asOfDate,
  acceptedCount,
}: {
  listedCount: number;
  requestedTop: number;
  rows: OgLeaderRow[];
  asOfDate: string;
  acceptedCount: number;
  canvasHeight?: number;
}) {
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
      }}
    >
      <div style={{ display: "flex", flexDirection: "column", flex: 1, padding: "22px 24px 12px" }}>
        <div
          style={{
            display: "flex",
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
            marginBottom: 12,
          }}
        >
          <PosterFaviconMark size={50} />
          <div
            style={{
              display: "flex",
              padding: "5px 10px",
              borderRadius: 999,
              border: "1px solid #10B981",
              color: "#047857",
              fontSize: 11,
              fontWeight: 700,
              background: "#ECFDF5",
            }}
          >
            LIVE
          </div>
        </div>

        <div
          style={{
            display: "flex",
            fontSize: 24,
            fontWeight: 700,
            lineHeight: 1.15,
            color: "#0A2342",
            marginBottom: 4,
          }}
        >
          {NATIONAL_PERFORMANCE_POLL_TITLE}
        </div>
        <div style={{ display: "flex", fontSize: 13, color: "#64748B", marginBottom: 14 }}>
          {`Top ${listedCount} · positive approval · ${acceptedCount > 0 ? `${acceptedCount.toLocaleString()} citizen ratings` : "Live rankings"}`}
        </div>

        <div style={{ display: "flex", flexDirection: "row", gap: 12 }}>
          {columns.map((col, colIndex) => (
            <div
              key={`col-${colIndex}`}
              style={{ display: "flex", flex: 1, flexDirection: "column", gap: 12 }}
            >
              {col.map((r) => (
                <SiteRankingCard key={`${r.rank}-${r.name}`} r={r} />
              ))}
            </div>
          ))}
        </div>
      </div>

      <div
        style={{
          display: "flex",
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "12px 24px 14px",
          borderTop: "1px solid #E2E8F0",
          fontSize: 11,
          color: "#64748B",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
          <div style={{ display: "flex" }}>{`Updated ${asOfDate}`}</div>
          <div style={{ display: "flex", fontSize: 10 }}>Voluntary poll · Portraits: KEWOPA</div>
        </div>
        <div style={{ display: "flex", fontWeight: 700, color: "#EA580C", fontSize: 13 }}>sautimtaani.site</div>
      </div>
    </div>
  );
}