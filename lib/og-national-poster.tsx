import type { OgLeaderRow } from "./og-national-leaderboard";

/** Story-style share image (WhatsApp / IG). Ideal 9:16; renderer may fall back if OG height is capped. */
export const POSTER_STORY_WIDTH = 1080;
export const POSTER_STORY_HEIGHT = 1920;
export const POSTER_STORY_HEIGHT_FALLBACK = 1200;

export const POSTER_WIDTH = POSTER_STORY_WIDTH;
export const POSTER_MAX_DIM = POSTER_STORY_HEIGHT;

/** Rows that fit on story canvas (2-column grid). */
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

/** Taller story first; fall back if the edge OG pipeline rejects the height. */
export function posterHeightCandidates(): number[] {
  return [POSTER_STORY_HEIGHT_FALLBACK, POSTER_STORY_HEIGHT];
}

function PosterFaviconMark({ size = 52 }: { size?: number }) {
  const font = size < 44 ? 16 : 20;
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
      }}
    >
      <div style={{ fontSize: font, fontWeight: 800, color: "#FFFFFF", letterSpacing: 1 }}>SM</div>
      <div style={{ width: size * 0.54, height: 4, borderRadius: 2, background: "#EA580C", marginTop: 4 }} />
    </div>
  );
}

function StoryCard({ r, compact }: { r: OgLeaderRow; compact: boolean }) {
  const photo = compact ? 48 : 58;
  const rankBox = compact ? 34 : 40;
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "row",
        alignItems: "center",
        gap: compact ? 8 : 10,
        padding: compact ? "6px 8px" : "8px 10px",
        borderRadius: 8,
        background: "#FDFBF7",
        border: "2px solid #EA580C",
      }}
    >
      {r.portraitUrl ? (
        <div
          style={{
            display: "flex",
            width: photo,
            height: photo,
            borderRadius: 6,
            overflow: "hidden",
            flexShrink: 0,
          }}
        >
          <img
            src={r.portraitUrl}
            alt=""
            width={photo}
            height={photo}
            style={{
              display: "flex",
              width: photo,
              height: photo,
              objectFit: "cover",
            }}
          />
        </div>
      ) : (
        <div
          style={{
            display: "flex",
            width: photo,
            height: photo,
            borderRadius: 6,
            background: "#E2E8F0",
            alignItems: "center",
            justifyContent: "center",
            fontSize: compact ? 12 : 14,
            fontWeight: 700,
            color: "#64748B",
          }}
        >
          {r.rank}
        </div>
      )}
      <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>
        <div
          style={{
            display: "flex",
            fontSize: compact ? 12 : 14,
            fontWeight: 800,
            color: "#0A2342",
            lineHeight: 1.15,
          }}
        >
          {r.name}
        </div>
        <div style={{ display: "flex", fontSize: compact ? 10 : 11, color: "#64748B" }}>{r.county}</div>
        <div
          style={{
            display: "flex",
            fontSize: compact ? 15 : 18,
            fontWeight: 800,
            color: "#EA580C",
            marginTop: 2,
          }}
        >
          {r.pct}
        </div>
      </div>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          width: rankBox,
          height: rankBox,
          background: "#0A2342",
          color: "#FFFFFF",
          fontSize: compact ? 13 : 15,
          fontWeight: 800,
        }}
      >
        {r.rank}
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
  const compact = listedCount > 8 || canvasHeight <= POSTER_STORY_HEIGHT_FALLBACK;
  const mid = Math.ceil(rows.length / 2);
  const columns = [rows.slice(0, mid), rows.slice(mid)];
  const heroYearSize = compact ? 52 : 64;
  const heroGap = compact ? 10 : 16;
  const gridGap = compact ? 5 : 7;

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
          padding: compact ? "14px 20px" : "18px 24px",
          background: "#0B2039",
        }}
      >
        <div style={{ display: "flex", flexDirection: "row", alignItems: "center", gap: 10 }}>
          <PosterFaviconMark size={compact ? 44 : 52} />
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ display: "flex", flexDirection: "row", alignItems: "center", gap: 6 }}>
              <div style={{ fontSize: compact ? 15 : 18, fontWeight: 800, color: "#FFFFFF", letterSpacing: 0.5 }}>
                SAUTI MTAANI
              </div>
              <div style={{ fontSize: compact ? 15 : 18, fontWeight: 800, color: "#F97316", letterSpacing: 0.5 }}>
                NAIROBI
              </div>
            </div>
            <div style={{ display: "flex", fontSize: 11, color: "#F5F0E8", marginTop: 2 }}>
              Citizen poll · Women Representatives
            </div>
          </div>
        </div>
        <div
          style={{
            display: "flex",
            padding: "5px 10px",
            borderRadius: 6,
            border: "2px solid #EA580C",
            color: "#FDBA74",
            fontSize: 11,
            fontWeight: 700,
          }}
        >
          LIVE
        </div>
      </div>

      <div
        style={{
          display: "flex",
          flexDirection: "column",
          flex: 1,
          padding: compact ? "16px 20px 12px" : "22px 28px 16px",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center", gap: 4 }}>
          <div
            style={{
              display: "flex",
              fontSize: compact ? 18 : 22,
              fontWeight: 800,
              letterSpacing: 1,
              color: "#0A2342",
              lineHeight: 1.1,
            }}
          >
            WOMEN REPRESENTATIVES
          </div>
          <div
            style={{
              display: "flex",
              fontSize: compact ? 16 : 19,
              fontWeight: 800,
              letterSpacing: 0.5,
              color: "#0A2342",
            }}
          >
            PERFORMANCE RANKINGS
          </div>
          <div
            style={{
              display: "flex",
              fontSize: heroYearSize,
              fontWeight: 800,
              color: "#EA580C",
              lineHeight: 1,
              marginTop: 4,
            }}
          >
            2026
          </div>
          <div style={{ display: "flex", fontSize: compact ? 13 : 15, fontWeight: 700, color: "#EA580C" }}>
            All 47 counties
          </div>
          <div style={{ display: "flex", fontSize: 11, color: "#64748B", marginTop: 2 }}>
            {`Top ${listedCount} · positive approval % · Ranks 1–${listedCount}`}
          </div>
        </div>

        <div
          style={{
            display: "flex",
            flexDirection: "row",
            flex: 1,
            gap: gridGap,
            marginTop: heroGap,
          }}
        >
          {columns.map((col, colIndex) => (
            <div
              key={`col-${colIndex}`}
              style={{ display: "flex", flex: 1, flexDirection: "column", gap: gridGap }}
            >
              {col.map((r) => (
                <StoryCard key={`${r.rank}-${r.name}`} r={r} compact={compact} />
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
          padding: compact ? "12px 20px" : "14px 28px",
          background: "#0B2039",
          fontSize: 11,
          color: "#E2E8F0",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
          <div style={{ display: "flex" }}>
            {acceptedCount > 0
              ? `${acceptedCount.toLocaleString()} citizen ratings · ${asOfDate}`
              : `Live rankings · ${asOfDate}`}
          </div>
          <div style={{ display: "flex", fontSize: 10, color: "#94A3B8" }}>
            Voluntary poll — not an official election · Portraits: KEWOPA
          </div>
        </div>
        <div style={{ display: "flex", fontWeight: 800, color: "#F97316", fontSize: 13 }}>sautimtaani.site</div>
      </div>
    </div>
  );
}