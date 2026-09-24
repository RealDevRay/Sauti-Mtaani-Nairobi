"use client";
import { useState } from "react";
import { useLang } from "@/lib/use-lang";
import { optionLabel } from "@/lib/poll-lang";
import type { Poll } from "@/lib/polls";
import type { PollAggregate } from "@/lib/aggregates";
import { t } from "@/lib/i18n";
import { rankCandidates, formatShare } from "@/lib/candidate-rank";
import { candidateImageSources } from "@/lib/candidate-images";
import { CandidateThumb } from "./CandidateThumb";

/**
 * Live ranking view for a single-choice candidate poll (the Nairobi Woman
 * Representative 2027 Survey): ranked rows with vote bars, counts and shares,
 * plus total/valid stat cards — the same information shape as the reference
 * live-poll interface. Renders from the already-suppressed aggregate, so a
 * single vote is visible immediately (threshold 1). Every candidate is listed
 * even before the first vote (all zeros) so the ballot is visible at once, and
 * ranks are still ordered by live vote count.
 */
export function LiveRanking({
  poll,
  agg,
  live = false,
}: {
  poll: Poll;
  agg: PollAggregate;
  live?: boolean;
}) {
  const [lang] = useLang();
  const [geoTab, setGeoTab] = useState<"constituency" | "ward">("constituency");
  const [geoExpanded, setGeoExpanded] = useState(false);

  const question = poll.questions.find((q) => q.type === "single_choice") ?? poll.questions[0];
  if (!question) return null;
  // Ranked by live votes (ties keep the office-requested ballot order).
  // Re-derived on every render, and the page refetches the tally every 30s —
  // so order, bar and percentage all move as soon as a new vote lands.
  // Keys below use the stable option id (not the label): labels change with
  // language, which would remount every row and lose bar transitions.
  const idByLabel = new Map(
    question.options.map((o) => [optionLabel(o, lang), o.id] as const)
  );
  const rows = rankCandidates(
    question.options.map((o) => {
      const found = agg.choiceCounts.find(
        (c) => c.questionId === question.id && c.optionId === o.id
      );
      // Absent row = true 0; threshold 1 means a present row is publishable.
      const votes = found ? (found.suppressed ?? 0) : 0;
      return { label: optionLabel(o, lang), votes };
    })
  ).map((r) => ({ ...r, key: idByLabel.get(r.label) ?? r.label }));
  const total = agg.acceptedCount;

  const activeConstituencies = agg.demographicBreakdown
    .filter((d) => d.dimension === "constituency" && typeof d.n === "number" && d.n > 0)
    .sort((a, b) => (b.n ?? 0) - (a.n ?? 0));

  const activeWards = agg.demographicBreakdown
    .filter((d) => d.dimension === "ward" && typeof d.n === "number" && d.n > 0)
    .sort((a, b) => (b.n ?? 0) - (a.n ?? 0));

  function cleanName(raw: string): string {
    return raw
      .split("-")
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
      .join(" ");
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <span className="inline-flex items-center rounded-full border border-office-orange/40 px-3 py-1 text-xs font-bold uppercase tracking-wide text-office-orange">
          {poll.status === "live"
            ? lang === "sw" ? "Kura inaendelea" : "Voting open"
            : poll.status}
        </span>
        {live && (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300" role="status">
            <span aria-hidden="true" className="inline-block h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-600" />
            {lang === "sw" ? "Moja kwa moja" : "Live"}
          </span>
        )}
      </div>

      <div>
        <h2 className="font-serif text-xl font-bold tracking-tight text-nairobi-deep dark:text-warm-sand">
          {lang === "sw" ? "Viwango vya moja kwa moja" : "Live Rankings"}
        </h2>
        <p className="mt-1 text-xs text-muted-stone">
          {t(lang, "results.acceptedResponses", { n: total })}
          {" · "}
          {lang === "sw"
            ? "Kura moja kwa kivinjari. Matokeo hubadilika moja kwa moja."
            : "One vote per browser. Results update live."}
        </p>
      </div>

      {/* Live Social Proof Milestone Badge */}
      {activeConstituencies.length > 0 && (
        <div className="flex items-center gap-2.5 rounded-lg border border-emerald-200 bg-emerald-50/70 p-3 text-xs text-emerald-950 dark:border-emerald-800/40 dark:bg-emerald-950/30 dark:text-emerald-300">
          <span className="relative flex h-2 w-2 shrink-0 items-center justify-center">
            <span className="absolute h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
            <span className="relative h-2 w-2 rounded-full bg-emerald-600" />
          </span>
          <div className="min-w-0 flex-1">
            <span className="font-bold">
              {lang === "sw" ? "Ushiriki Mtaani: " : "Live County Turnout: "}
            </span>
            <span className="text-emerald-800 dark:text-emerald-300">
              {lang === "sw"
                ? `Kura zimerekodiwa kote katika maeneo bunge ${activeConstituencies.length} (Kikao kikuu: ${activeConstituencies.slice(0, 3).map((c) => cleanName(c.key)).join(", ")})`
                : `Active participation recorded across ${activeConstituencies.length} constituencies (Leading: ${activeConstituencies.slice(0, 3).map((c) => cleanName(c.key)).join(", ")})`}
            </span>
          </div>
        </div>
      )}

      {/* Candidates always render — including before the first vote, so the
          ballot is visible immediately rather than an empty "no responses"
          placeholder. Votes stay 0 until residents vote. */}
      <ol className="card divide-y divide-stone-100 dark:divide-white/10 !p-0 overflow-hidden">
        {rows.map((r, i) => (
          <li key={r.key} className="flex items-center gap-3 p-3.5">
            <span aria-hidden="true" className="w-6 shrink-0 text-center font-mono text-base font-bold text-stone-400">
              {i + 1}
            </span>
            <CandidateThumb label={r.label} sources={candidateImageSources(r.label)} />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-bold text-nairobi-deep dark:text-warm-sand">{r.label}</p>
              <div
                className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-stone-100 dark:bg-white/10"
                role="img"
                aria-label={`${r.label}: ${r.votes} votes, ${formatShare(r.share)}`}
              >
                <div
                  className="h-full rounded-full bg-nairobi-deep transition-[width] dark:bg-warm-sand"
                  style={{ width: `${r.barPct}%` }}
                />
              </div>
              <p className="mt-1 text-xs text-muted-stone">
                {r.votes} {r.votes === 1 ? (lang === "sw" ? "kura" : "vote") : lang === "sw" ? "kura" : "votes"}
              </p>
            </div>
            <span className="shrink-0 font-mono text-sm font-bold text-nairobi-deep dark:text-warm-sand">{formatShare(r.share)}</span>
          </li>
        ))}
      </ol>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4" aria-label={lang === "sw" ? "Takwimu" : "Statistics"}>
        {[
          { v: String(total), en: "Total voters", sw: "Wapiga kura" },
          { v: String(total), en: "Valid ballots", sw: "Kura halali" },
          { v: "0", en: "Rejected ballots", sw: "Kura zilizokataliwa" },
          { v: total > 0 ? "100%" : "—", en: "Turnout", sw: "Mahudhurio" },
        ].map((s) => (
          <div key={s.en} className="rounded-lg border border-stone-200/90 bg-white p-3.5 text-center shadow-sm dark:border-white/10 dark:bg-white/5">
            <p className="font-serif text-2xl font-bold text-nairobi-deep dark:text-warm-sand">{s.v}</p>
            <p className="mt-1 text-[11px] font-semibold uppercase tracking-wider text-muted-stone">
              {lang === "sw" ? s.sw : s.en}
            </p>
          </div>
        ))}
      </div>

      {/* Neighborhood Turnout Explorer */}
      {total > 0 && activeConstituencies.length > 0 && (
        <div className="card space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-nairobi-deep dark:text-warm-sand">
                {lang === "sw" ? "Ushiriki kwa Maeneo Bunge & Wodi" : "Turnout by Constituency & Ward"}
              </h3>
              <p className="text-xs text-muted-stone">
                {lang === "sw"
                  ? "Tazama jinsi wakazi wa mitaa mbalimbali ya Nairobi wanavyoshiriki."
                  : "See how residents across Nairobi's localities are participating."}
              </p>
            </div>
            <div className="flex items-center gap-1 rounded-lg bg-stone-100 p-1 text-xs dark:bg-white/10">
              <button
                type="button"
                onClick={() => setGeoTab("constituency")}
                className={`rounded px-2.5 py-1 font-semibold transition ${
                  geoTab === "constituency"
                    ? "bg-white text-nairobi-deep shadow-sm dark:bg-nairobi-deep dark:text-warm-sand"
                    : "text-muted-stone hover:text-nairobi-deep"
                }`}
              >
                {lang === "sw" ? "Maeneo Bunge" : "Constituencies"}
              </button>
              <button
                type="button"
                onClick={() => setGeoTab("ward")}
                className={`rounded px-2.5 py-1 font-semibold transition ${
                  geoTab === "ward"
                    ? "bg-white text-nairobi-deep shadow-sm dark:bg-nairobi-deep dark:text-warm-sand"
                    : "text-muted-stone hover:text-nairobi-deep"
                }`}
              >
                {lang === "sw" ? "Wodi" : "Wards"}
              </button>
            </div>
          </div>

          <div className="space-y-2 pt-1">
            {(geoTab === "constituency" ? activeConstituencies : activeWards)
              .slice(0, geoExpanded ? 20 : 5)
              .map((item) => {
                const count = item.n ?? 0;
                const sharePct = total > 0 ? Math.round((count / total) * 100) : 0;
                return (
                  <div key={item.key} className="space-y-1">
                    <div className="flex items-center justify-between text-xs font-semibold">
                      <span className="text-nairobi-deep dark:text-warm-sand">{cleanName(item.key)}</span>
                      <span className="text-muted-stone">
                        {count} {count === 1 ? (lang === "sw" ? "kura" : "vote") : lang === "sw" ? "kura" : "votes"} ({sharePct}%)
                      </span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-stone-100 dark:bg-white/10">
                      <div
                        className="h-full rounded-full bg-civic-orange transition-all duration-300"
                        style={{ width: `${Math.min(100, Math.max(4, sharePct))}%` }}
                      />
                    </div>
                  </div>
                );
              })}
          </div>

          {(geoTab === "constituency" ? activeConstituencies : activeWards).length > 5 && (
            <button
              type="button"
              onClick={() => setGeoExpanded(!geoExpanded)}
              className="text-xs font-semibold text-civic-orange underline hover:text-nairobi-deep"
            >
              {geoExpanded
                ? (lang === "sw" ? "Onyesha machache" : "Show less")
                : (lang === "sw" ? `Onyesha yote (${(geoTab === "constituency" ? activeConstituencies : activeWards).length})` : `Show all (${(geoTab === "constituency" ? activeConstituencies : activeWards).length})`)}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
