"use client";
import { useState } from "react";
import type { PollAggregate } from "@/lib/aggregates";

function cleanName(raw: string): string {
  return raw
    .split("-")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}

export function RankingGeoExplorer({
  agg,
  lang,
}: {
  agg: PollAggregate;
  lang: "en" | "sw";
}) {
  const [geoTab, setGeoTab] = useState<"constituency" | "ward">("constituency");
  const [geoExpanded, setGeoExpanded] = useState(false);
  const total = agg.acceptedCount;

  const activeConstituencies = agg.demographicBreakdown
    .filter((d) => d.dimension === "constituency" && typeof d.n === "number" && d.n > 0)
    .sort((a, b) => (b.n ?? 0) - (a.n ?? 0));

  const activeWards = agg.demographicBreakdown
    .filter((d) => d.dimension === "ward" && typeof d.n === "number" && d.n > 0)
    .sort((a, b) => (b.n ?? 0) - (a.n ?? 0));

  if (total <= 0 || activeConstituencies.length === 0) return null;

  const active = geoTab === "constituency" ? activeConstituencies : activeWards;

  return (
    <div className="card space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-bold text-nairobi-deep dark:text-warm-sand">
            {lang === "sw" ? "Ushiriki kwa maeneo bunge na wodi" : "Participation by constituency & ward"}
          </h3>
          <p className="text-xs text-text-secondary">
            {lang === "sw"
              ? "Idadi ya majibu ya hiari kutoka kila eneo."
              : "Count of voluntary responses from each area."}
          </p>
        </div>
        <div className="flex items-center gap-1 rounded-md bg-surface-muted p-1 text-xs dark:bg-white/10">
          <button
            type="button"
            onClick={() => setGeoTab("constituency")}
            className={`rounded px-2.5 py-1 font-semibold transition ${
              geoTab === "constituency"
                ? "bg-civic-white text-nairobi-deep shadow-sm dark:bg-nairobi-deep dark:text-warm-sand"
                : "text-text-secondary hover:text-nairobi-deep"
            }`}
          >
            {lang === "sw" ? "Maeneo bunge" : "Constituencies"}
          </button>
          <button
            type="button"
            onClick={() => setGeoTab("ward")}
            className={`rounded px-2.5 py-1 font-semibold transition ${
              geoTab === "ward"
                ? "bg-civic-white text-nairobi-deep shadow-sm dark:bg-nairobi-deep dark:text-warm-sand"
                : "text-text-secondary hover:text-nairobi-deep"
            }`}
          >
            {lang === "sw" ? "Wodi" : "Wards"}
          </button>
        </div>
      </div>

      <div className="space-y-2 pt-1">
        {active.slice(0, geoExpanded ? 20 : 5).map((item) => {
          const count = item.n ?? 0;
          const sharePct = total > 0 ? Math.round((count / total) * 100) : 0;
          return (
            <div key={item.key} className="space-y-1">
              <div className="flex items-center justify-between gap-2 text-xs font-semibold">
                <span className="min-w-0 truncate text-nairobi-deep dark:text-warm-sand">{cleanName(item.key)}</span>
                <span className="tabular-nums shrink-0 text-text-secondary">
                  {count} ({sharePct}%)
                </span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-sm bg-surface-muted dark:bg-white/10">
                <div
                  className="h-full rounded-sm bg-civic-orange transition-[width]"
                  style={{ width: `${Math.min(100, sharePct)}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>

      {active.length > 5 ? (
        <button
          type="button"
          onClick={() => setGeoExpanded(!geoExpanded)}
          className="text-xs font-semibold text-civic-orange underline hover:text-nairobi-deep"
        >
          {geoExpanded
            ? lang === "sw"
              ? "Onyesha machache"
              : "Show less"
            : lang === "sw"
              ? `Onyesha yote (${active.length})`
              : `Show all (${active.length})`}
        </button>
      ) : null}
    </div>
  );
}