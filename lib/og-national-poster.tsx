import type { OgLeaderRow } from "./og-national-leaderboard";
import { NATIONAL_PERFORMANCE_POLL_TITLE } from "./national-share";

/** Story-style share image (WhatsApp / IG). Ideal 9:16; renderer may fall back if OG height is capped. */
export const POSTER_STORY_WIDTH = 1080;
export const POSTER_STORY_HEIGHT = 1920;
export const POSTER_STORY_HEIGHT_FALLBACK = 1200;

export const POSTER_WIDTH = POSTER_STORY_WIDTH;
export const POSTER_MAX_DIM = POSTER_STORY_HEIGHT;

/** Top-10 download → 8 leaders (fits story with large site-style cards). */
export function posterListedCount(requestedTop: number): number {
  return requestedTop <= 10 ? 8 : 20;
}

export function posterDimensions(
  listedCount: number,
  height: number = POSTER_STORY_HEIGHT
): { width: number; height: number } {
  void listedCount;
  return { width: POSTER_STORY_WIDTH, height };
}

export function posterHeightCandidates(): number[] {
  return [POSTER_STORY_HEIGHT, POSTER_STORY_HEIGHT_FALLBACK];
}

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

/** Matches live rankings cards (NationalRankingCard). */
function SiteRankingCard({ r, large }: { r: OgLeaderRow; large: boolean }) {
  const photoW = large ? 88 : 72;
  const photoH = large ? 112 : 92;
  const barPct = Math.min(100, Math.max(0, r.approvalPct));
  const rankLabel = `#${r.rank}`;

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "row",
        alignItems: "flex-start",
        gap: large ? 14 : 12,
        padding: large ? "14px 16px" : "12px 14px",
        borderRadius: 10,
        background: "#FFFFFF",
        border: "1px solid #E2E8F0",
        flex: 1,
      }}
    >
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 6, flexShrink: 0 }}>
        <div
          style={{
            display: "flex",
            fontSize: 12,
            fontWeight: 700,
            color: "#64748B",
          }}
        >
          {rankLabel}
        </div>
        {r.portraitUrl ? (
          <div
            style={{
              display: "flex",
              width: photoW,
              height: photoH,
              borderRadius: 8,
              overflow: "hidden",
              border: "1px solid #E2E8F0",
            }}
          >
            <img
              src={r.portraitUrl}
              alt=""
              width={photoW}
              height={photoH}
              style={{
                display: "flex",
                width: photoW,
                height: photoH,
                objectFit: "cover",
              }}
            />
          </div>
        ) : (
          <div
            style={{
              display: "flex",
              width: photoW,
              height: photoH,
              borderRadius: 8,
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
        <div style={{ display: "flex", flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", gap: 8 }}>
          <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>
            <div
              style={{
                display: "flex",
                fontSize: large ? 17 : 15,
                fontWeight: 700,
                color: "#0A2342",
                lineHeight: 1.2,
              }}
            >
              {r.name}
            </div>
            <div style={{ display: "flex", fontSize: large ? 13 : 12, fontWeight: 500, color: "#64748B", marginTop: 4 }}>
              {r.county}
            </div>
          </div>
          <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", flexShrink: 0 }}>
            <div
              style={{
                display: "flex",
                fontSize: large ? 28 : 24,
                fontWeight: 700,
                color: "#0A2342",
                lineHeight: 1,
              }}
            >
              {r.pct}
            </div>
            <div
              style={{
                display: "flex",
                fontSize: 9,
                fontWeight: 600,
                color: "#64748B",
                letterSpacing: 0.6,
                marginTop: 6,
              }}
            >
              POSITIVE APPROVAL
            </div>
          </div>
        </div>
        <div
          style={{
            display: "flex",
            width: "100%",
            height: 6,
            borderRadius: 2,
            background: "#F1F5F9",
            marginTop: 10,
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
        <div style={{ display: "flex", fontSize: 12, color: "#64748B", marginTop: 8 }}>
          {r.ratingCount > 0 ? `${r.ratingCount.toLocaleString()} ratings` : "Awaiting responses"}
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
  canvasHeight,
}: {
  listedCount: number;
  requestedTop: number;
  rows: OgLeaderRow[];
  asOfDate: string;
  acceptedCount: number;
  canvasHeight: number;
}) {
  const large = listedCount <= 8 && canvasHeight >= POSTER_STORY_HEIGHT_FALLBACK;
  const mid = Math.ceil(rows.length / 2);
  const columns = [rows.slice(0, mid), rows.slice(mid)];
  const gridGap = large ? 12 : 8;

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
          flexDirection: "column",
          flex: 1,
          padding: large ? "24px 28px 16px" : "20px 22px 14px",
        }}
      >
        <div
          style={{
            display: "flex",
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
            marginBottom: 14,
          }}
        >
          <PosterFaviconMark size={large ? 52 : 46} />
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
            fontSize: large ? 26 : 22,
            fontWeight: 700,
            lineHeight: 1.15,
            color: "#0A2342",
            marginBottom: 6,
          }}
        >
          {NATIONAL_PERFORMANCE_POLL_TITLE}
        </div>
        <div style={{ display: "flex", fontSize: 13, color: "#64748B", marginBottom: large ? 16 : 12 }}>
          {`Top ${listedCount} · positive approval · ${acceptedCount > 0 ? `${acceptedCount.toLocaleString()} citizen ratings` : "Live rankings"}`}
        </div>

        <div
          style={{
            display: "flex",
            flexDirection: "row",
            flex: 1,
            gap: gridGap,
            alignItems: "stretch",
          }}
        >
          {columns.map((col, colIndex) => (
            <div
              key={`col-${colIndex}`}
              style={{
                display: "flex",
                flex: 1,
                flexDirection: "column",
                gap: gridGap,
                justifyContent: "space-between",
              }}
            >
              {col.map((r) => (
                <SiteRankingCard key={`${r.rank}-${r.name}`} r={r} large={large} />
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
          padding: "12px 28px 16px",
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