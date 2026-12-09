import type { OgLeaderRow } from "./og-national-leaderboard";
import { NATIONAL_PERFORMANCE_POLL_TITLE, nationalRankingsUrl } from "./national-share";
import { formatCountyWithCode } from "./county-display";
import { t, type Lang } from "./i18n";
import { NATIONAL_POSTER_STORY_LIMIT, type NationalPosterFormat } from "./national-constants";

const POSTER_WIDTH = 1440;
const HEADER_HEIGHT = 174;
const FOOTER_HEIGHT = 78;
const ROW_HEIGHT = 112;
const ROW_GAP = 12;
const GRID_PADDING = 24;
const STORY_ROW_HEIGHT = 144;
const STORY_HEADER_HEIGHT = 216;
const STORY_FOOTER_HEIGHT = 100;
const NAVY = "#0A2342";
const CREAM = "#F5F0E8";
const ORANGE = "#F58A43";
const SECONDARY = "#475569";

export const OG_SHARE_WIDTH = 1200;
export const OG_SHARE_HEIGHT = 630;
export const OG_SHARE_LEADER_COUNT = 3;

export function posterDimensions(rankedCount: number, format: NationalPosterFormat = "full") {
  if (format === "top10") return { width: 1080, height: 1920 };
  const rowCount = Math.max(1, Math.ceil(rankedCount / 2));
  return {
    width: POSTER_WIDTH,
    height: HEADER_HEIGHT + FOOTER_HEIGHT + 2 * GRID_PADDING
      + rowCount * ROW_HEIGHT + (rowCount - 1) * ROW_GAP,
  };
}

function RankingGraphicRow({ row, lang, story = false }: { row: OgLeaderRow; lang: Lang; story?: boolean }) {
  const count = row.positiveCount == null
    ? `${row.ratingCount} ${lang === "sw" ? "tathmini" : "ratings"}`
    : t(lang, "national.rankings.positiveCount", { positive: row.positiveCount, total: row.ratingCount });
  const initials = row.name.split(/\s+/).slice(0, 2).map((part) => part[0]).join("");
  const rankText = `#${row.rank}`;
  const portraitWidth = story ? 77 : 59;
  const portraitHeight = story ? 100 : 76;

  return (
    <div style={{
      display: "flex", alignItems: "center", flex: 1, minWidth: 0, height: story ? STORY_ROW_HEIGHT : ROW_HEIGHT, boxSizing: "border-box",
      gap: 14, padding: "12px 16px", borderRadius: 12, border: "1px solid #DADDE2", background: "#FFFFFF",
    }}>
      <div style={{
        display: "flex", width: story ? 66 : 56, height: story ? 54 : 46, flexShrink: 0, justifyContent: "center", alignItems: "center",
        borderRadius: 7, background: NAVY, color: "#FFFFFF", fontSize: story ? 27 : 21, fontWeight: 700,
      }}>{rankText}</div>
      {row.portraitUrl ? (
        // eslint-disable-next-line @next/next/no-img-element -- Satori draws this image into the PNG.
        <img src={row.portraitUrl} alt="" width={portraitWidth} height={portraitHeight} style={{ objectFit: "cover", borderRadius: 6, flexShrink: 0 }} />
      ) : (
        <div style={{
          display: "flex", width: portraitWidth, height: portraitHeight, justifyContent: "center", alignItems: "center",
          borderRadius: 6, background: "#E8EDF2", fontWeight: 700, fontSize: 21, flexShrink: 0,
        }}>{initials}</div>
      )}
      <div style={{ display: "flex", flexDirection: "column", flex: 1, minWidth: 0, gap: 3 }}>
        <div style={{ display: "flex", fontSize: story ? 32 : 24, lineHeight: 1.1, fontWeight: 700 }}>{row.name}</div>
        <div style={{ display: "flex", color: SECONDARY, fontSize: story ? 22 : 16 }}>{formatCountyWithCode(row.countyCode, row.county)}</div>
        <div style={{ display: "flex", color: SECONDARY, fontSize: story ? 21 : 15 }}>{count}</div>
      </div>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", flexShrink: 0 }}>
        <div style={{ display: "flex", fontSize: story ? 48 : 37, fontWeight: 800, lineHeight: 1 }}>{row.pct}</div>
        <div style={{ display: "flex", fontSize: story ? 17 : 12, color: SECONDARY, marginTop: 5 }}>{t(lang, "national.rankings.approval")}</div>
      </div>
    </div>
  );
}

interface RankingGraphicProps {
  rows: OgLeaderRow[];
  asOfDate: string;
  acceptedCount: number;
  lang: Lang;
}

function GraphicHeader({ title, stats, story = false }: { title: string; stats: string; story?: boolean }) {
  return (
    <div style={{
      display: "flex", flexDirection: "column", justifyContent: "center", height: story ? STORY_HEADER_HEIGHT : HEADER_HEIGHT, flexShrink: 0, boxSizing: "border-box",
      padding: "18px 36px", background: NAVY, borderBottom: `6px solid ${ORANGE}`, color: "#FFFFFF", gap: 8,
    }}>
      <div style={{ display: "flex", color: ORANGE, fontSize: 17, letterSpacing: 2, fontWeight: 800 }}>SAUTI MTAANI NAIROBI</div>
      <div style={{ display: "flex", fontSize: story ? 46 : 39, fontWeight: 800, lineHeight: 1.05 }}>{title}</div>
      <div style={{ display: "flex", fontSize: story ? 24 : 18, color: "#E2E8F0" }}>{stats}</div>
    </div>
  );
}

function GraphicFooter({ asOfDate, lang, story = false }: Pick<RankingGraphicProps, "asOfDate" | "lang"> & { story?: boolean }) {
  return (
    <div style={{
      display: "flex", justifyContent: "space-between", alignItems: "center", height: story ? STORY_FOOTER_HEIGHT : FOOTER_HEIGHT, flexShrink: 0, boxSizing: "border-box",
      padding: "0 36px", background: NAVY, color: "#E2E8F0", gap: 16,
    }}>
      <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
        <div style={{ display: "flex", fontSize: 15 }}>
          {lang === "sw" ? `Takwimu za ${asOfDate}` : `Snapshot ${asOfDate}`}
        </div>
        <div style={{ display: "flex", fontSize: 13 }}>
          {lang === "sw" ? "Kura ya hiari · Picha za KEWOPA" : "Voluntary poll · Portraits by KEWOPA"}
        </div>
      </div>
      <div style={{ display: "flex", fontSize: 20, color: ORANGE, fontWeight: 700 }}>
        {nationalRankingsUrl().replace(/^https:\/\//, "")}
      </div>
    </div>
  );
}

function rankingTitle(lang: Lang) {
  return lang === "sw" ? "Ukadiriaji wa Utendaji wa Wawakilishi wa Wanawake 2026" : NATIONAL_PERFORMANCE_POLL_TITLE;
}

function rankingStats(lang: Lang, acceptedCount: number) {
  const count = acceptedCount.toLocaleString(lang === "sw" ? "sw-KE" : "en-KE");
  return lang === "sw" ? `${count} kura zilizokubaliwa · Asilimia ya kukubalika` : `${count} accepted votes · Positive approval`;
}

function NoRankedCounties({ lang }: { lang: Lang }) {
  return (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "center", height: ROW_HEIGHT, color: SECONDARY, fontSize: 22 }}>
      {lang === "sw" ? "Bado hakuna kaunti zenye nafasi." : "No counties are ranked yet."}
    </div>
  );
}

export function OgNationalPosterLayout({ rows, asOfDate, acceptedCount, lang, format }: RankingGraphicProps & { format: NationalPosterFormat }) {
  const story = format === "top10";
  const visibleRows = story ? rows.slice(0, NATIONAL_POSTER_STORY_LIMIT) : rows;
  const columnCount = story ? 1 : 2;
  const stats = rankingStats(lang, acceptedCount);
  const storyStats = story && visibleRows.length > 0
    ? `${lang === "sw" ? "Bora" : "Top"} ${visibleRows.length} · ${stats}`
    : stats;
  return (
    <div style={{ display: "flex", flexDirection: "column", width: "100%", height: "100%", background: CREAM, color: NAVY, fontFamily: "Source Sans 3" }}>
      <GraphicHeader title={rankingTitle(lang)} stats={storyStats} story={story} />
      <div style={{
        display: "flex", flexDirection: "column", flex: story ? 1 : undefined, justifyContent: story ? "center" : "flex-start",
        flexShrink: 0, padding: `${GRID_PADDING}px 36px`, gap: ROW_GAP,
      }}>
        {visibleRows.length === 0 && <NoRankedCounties lang={lang} />}
        {Array.from({ length: Math.ceil(visibleRows.length / columnCount) }, (_, index) => {
          const group = visibleRows.slice(index * columnCount, (index + 1) * columnCount);
          return (
            <div key={group[0].countyCode ?? index} style={{ display: "flex", gap: ROW_GAP }}>
              {group.map((row) => <RankingGraphicRow key={row.countyCode ?? row.name} row={row} lang={lang} story={story} />)}
            </div>
          );
        })}
      </div>
      <GraphicFooter asOfDate={asOfDate} lang={lang} story={story} />
    </div>
  );
}

export function OgNationalOpenGraphLayout({
  rows,
  acceptedCount,
  asOfDate,
  lang,
  variant,
}: RankingGraphicProps & { variant: "rankings" | "ballot" }) {
  const stats = variant === "ballot"
    ? (lang === "sw" ? "Tathmini Mwakilishi wa Wanawake wa kaunti yako" : "Rate your county Woman Representative")
    : rankingStats(lang, acceptedCount);

  return (
    <div style={{ display: "flex", flexDirection: "column", width: "100%", height: "100%", background: CREAM, color: NAVY, fontFamily: "Source Sans 3" }}>
      <GraphicHeader title={rankingTitle(lang)} stats={stats} />
      <div style={{
        display: "flex", flexDirection: "column", justifyContent: "center", flex: 1, padding: "8px 36px", gap: ROW_GAP,
      }}>
        {rows.length === 0 && <NoRankedCounties lang={lang} />}
        {rows.slice(0, OG_SHARE_LEADER_COUNT).map((row) => (
          <div key={row.countyCode ?? row.name} style={{ display: "flex", height: ROW_HEIGHT }}>
            <RankingGraphicRow row={row} lang={lang} />
          </div>
        ))}
      </div>
      <GraphicFooter asOfDate={asOfDate} lang={lang} />
    </div>
  );
}
