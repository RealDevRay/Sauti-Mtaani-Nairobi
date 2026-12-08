import type { OgLeaderRow } from "./og-national-leaderboard";
import { NATIONAL_PERFORMANCE_POLL_TITLE } from "./national-share";

import { formatCountyWithCode } from "@/lib/county-display";

export const POSTER_STORY_WIDTH = 1080;
export const POSTER_STORY_HEIGHT = 1920;
export const POSTER_STORY_HEIGHT_FALLBACK = 1200;
/** Leaders on the story poster (fills canvas; no top-20 variant). */
export const POSTER_LEADER_COUNT_COMPACT = 14;
/** Story height tuned for 14 rows × 2 cols + header/footer (avoids dead band at bottom). */
export const POSTER_FILLED_HEIGHT = 1720;

export const POSTER_WIDTH = POSTER_STORY_WIDTH;
export const POSTER_MAX_DIM = POSTER_STORY_HEIGHT;

export function posterListedCount(_requestedTop?: number): number {
  return POSTER_LEADER_COUNT_COMPACT;
}

export function posterDimensions(
  listedCount: number,
  height?: number
): { width: number; height: number } {
  const h =
    height ??
    (listedCount >= POSTER_LEADER_COUNT_COMPACT ? POSTER_FILLED_HEIGHT : POSTER_STORY_HEIGHT);
  return { width: POSTER_STORY_WIDTH, height: h };
}

export function posterHeightCandidates(listedCount: number): number[] {
  if (listedCount >= POSTER_LEADER_COUNT_COMPACT) {
    return [POSTER_FILLED_HEIGHT, POSTER_STORY_HEIGHT_FALLBACK];
  }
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

/** Same structure as NationalRankingCard: portrait | body | %. */
function SiteRankingCard({
  r,
  density,
  fillHeight = false,
}: {
  r: OgLeaderRow;
  density: "cozy" | "compact" | "dense" | "og";
  fillHeight?: boolean;
}) {
  const photoW = density === "og" ? 108 : density === "cozy" ? 100 : density === "compact" ? 88 : 72;
  const photoH = density === "og" ? 142 : density === "cozy" ? 128 : density === "compact" ? 112 : 92;
  const barPct = Math.min(100, Math.max(0, r.approvalPct));
  const rankLabel = `#${r.rank}`;

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "row",
        alignItems: fillHeight ? "center" : "flex-start",
        gap: density === "dense" ? 8 : density === "og" ? 12 : 10,
        padding:
          density === "og" ? "16px 18px" : density === "dense" ? "10px 12px" : "12px 14px",
        borderRadius: density === "og" ? 10 : 8,
        background: "#FFFFFF",
        border: "1px solid #E2E8F0",
        flex: 1,
        width: fillHeight ? "100%" : undefined,
        height: fillHeight ? "100%" : undefined,
      }}
    >
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 4, flexShrink: 0 }}>
        <div
          style={{
            display: "flex",
            fontSize: density === "og" ? 14 : 12,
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
              borderRadius: 6,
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
            fontSize: density === "og" ? 17 : density === "dense" ? 14 : 15,
            fontWeight: 700,
            color: "#0A2342",
            lineHeight: 1.25,
          }}
        >
          {r.name}
        </div>
        <div
          style={{
            display: "flex",
            fontSize: density === "og" ? 13 : density === "dense" ? 11 : 12,
            fontWeight: 500,
            color: "#64748B",
            marginTop: 2,
          }}
        >
          {formatCountyWithCode(r.countyCode, r.county)}
        </div>
        <div
          style={{
            display: "flex",
            width: "100%",
            height: density === "og" ? 8 : 6,
            borderRadius: 2,
            background: "#F1F5F9",
            marginTop: density === "og" ? 10 : 8,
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
        <div
          style={{
            display: "flex",
            fontSize: density === "og" ? 13 : 12,
            color: "#64748B",
            marginTop: density === "og" ? 8 : 6,
          }}
        >
          {r.ratingCount > 0 ? `${r.ratingCount.toLocaleString()} ratings` : "Awaiting responses"}
        </div>
        {density !== "og" ? (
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
        ) : null}
      </div>

      <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", flexShrink: 0 }}>
        <div
          style={{
            display: "flex",
            fontSize: density === "og" ? 32 : density === "dense" ? 22 : 24,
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
            fontSize: density === "og" ? 11 : 10,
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

/** Landscape share preview (WhatsApp, X, Facebook) — same palette as the downloadable poster. */
export const OG_SHARE_WIDTH = 1200;
export const OG_SHARE_HEIGHT = 630;
export const OG_SHARE_LEADER_COUNT = 3;
/** Fixed card band height — Satori needs explicit px to avoid empty space above the footer. */
export const OG_SHARE_CARD_ROW_HEIGHT = 445;
export const OG_SHARE_FOOTER_HEIGHT = 54;

export function OgNationalOpenGraphLayout({
  rows,
  acceptedCount,
  asOfDate,
  variant = "rankings",
}: {
  rows: OgLeaderRow[];
  acceptedCount: number;
  asOfDate: string;
  variant?: "rankings" | "ballot";
}) {
  const leaders = rows.slice(0, OG_SHARE_LEADER_COUNT);
  const subtitle =
    variant === "ballot"
      ? "Rate your county Woman Representative · One vote per person"
      : acceptedCount > 0
        ? `Positive approval · ${acceptedCount.toLocaleString()} citizen ratings`
        : "Live county rankings · All 47 counties";

  return (
    <div
      style={{
        width: OG_SHARE_WIDTH,
        height: OG_SHARE_HEIGHT,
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
          padding: "18px 32px 10px",
          height: OG_SHARE_HEIGHT - OG_SHARE_FOOTER_HEIGHT,
        }}
      >
        <div
          style={{
            display: "flex",
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
            marginBottom: 8,
          }}
        >
          <PosterFaviconMark size={48} />
          <div
            style={{
              display: "flex",
              padding: "5px 12px",
              borderRadius: 999,
              border: "1px solid #10B981",
              color: "#047857",
              fontSize: 12,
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
            lineHeight: 1.1,
            color: "#0A2342",
            marginBottom: 4,
          }}
        >
          {NATIONAL_PERFORMANCE_POLL_TITLE}
        </div>
        <div style={{ display: "flex", fontSize: 14, color: "#64748B", marginBottom: 10 }}>{subtitle}</div>

        <div
          style={{
            display: "flex",
            flexDirection: "row",
            height: OG_SHARE_CARD_ROW_HEIGHT,
            gap: 14,
            alignItems: "stretch",
          }}
        >
          {leaders.length > 0 ? (
            leaders.map((r) => (
              <div
                key={`${r.rank}-${r.name}`}
                style={{ display: "flex", flex: 1, minWidth: 0, height: OG_SHARE_CARD_ROW_HEIGHT }}
              >
                <SiteRankingCard r={r} density="og" fillHeight />
              </div>
            ))
          ) : (
            <div
              style={{
                display: "flex",
                flex: 1,
                height: OG_SHARE_CARD_ROW_HEIGHT,
                alignItems: "center",
                justifyContent: "center",
                borderRadius: 8,
                border: "1px dashed #CBD5E1",
                color: "#64748B",
                fontSize: 18,
              }}
            >
              Live rankings updating…
            </div>
          )}
        </div>
      </div>

      <div
        style={{
          display: "flex",
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          height: OG_SHARE_FOOTER_HEIGHT,
          padding: "0 32px",
          borderTop: "1px solid #E2E8F0",
          fontSize: 12,
          color: "#64748B",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
          <div style={{ display: "flex" }}>{`Updated ${asOfDate}`}</div>
          <div style={{ display: "flex", fontSize: 11 }}>Voluntary poll · Portraits: KEWOPA</div>
        </div>
        <div style={{ display: "flex", fontWeight: 700, color: "#EA580C", fontSize: 14 }}>sautimtaani.site</div>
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
  const density: "cozy" | "compact" | "dense" =
    listedCount > POSTER_LEADER_COUNT_COMPACT ? "dense" : listedCount > 8 ? "compact" : "cozy";
  const gridGap = density === "dense" ? 6 : density === "compact" ? 8 : 10;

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
          padding: "22px 24px 0",
          minHeight: 0,
        }}
      >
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
          {`Positive approval · ${acceptedCount > 0 ? `${acceptedCount.toLocaleString()} citizen ratings` : "Live rankings"}`}
        </div>

        <div
          style={{
            display: "flex",
            flexDirection: "row",
            flex: 1,
            gap: gridGap,
            minHeight: 0,
            paddingBottom: 10,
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
                minHeight: 0,
              }}
            >
              {col.map((r) => (
                <SiteRankingCard key={`${r.rank}-${r.name}`} r={r} density={density} />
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