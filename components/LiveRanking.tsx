"use client";
import { useState } from "react";
import Image from "next/image";
import { useLang } from "@/lib/use-lang";
import { optionLabel } from "@/lib/poll-lang";
import type { Poll } from "@/lib/polls";
import type { PollAggregate } from "@/lib/aggregates";
import { t } from "@/lib/i18n";
import { rankCandidates, formatShare } from "@/lib/candidate-rank";
import { candidateImageSources, candidateInitials } from "@/lib/candidate-images";

/**
 * Candidate thumbnail with a fallback chain: each registered filename is tried
 * in turn (so both "Esther Passaris.webp" and "esther-passaris-odm.webp" work),
 * and once all are exhausted — including when no file has been dropped in yet —
 * we render initials. A missing photo is never an error.
 */
function CandidateThumb({ label, sources }: { label: string; sources: string[] }) {
  const [index, setIndex] = useState(0);
  const src = sources[index];
  if (src) {
    return (
      <Image
        src={src}
        alt=""
        width={40}
        height={40}
        loading="lazy"
        onError={() => setIndex((i) => i + 1)}
        className="h-10 w-10 shrink-0 rounded-full bg-stone-100 object-cover ring-1 ring-stone-200 dark:bg-white/10 dark:ring-white/10"
      />
    );
  }
  return (
    <span
      aria-hidden="true"
      className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-stone-200 text-xs font-bold text-stone-600 dark:bg-white/10 dark:text-warm-sand"
    >
      {candidateInitials(label)}
    </span>
  );
}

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
  const question = poll.questions.find((q) => q.type === "single_choice") ?? poll.questions[0];
  if (!question) return null;
  // Ranked by live votes (ties keep the office-requested ballot order).
  // Re-derived on every render, and the page refetches the tally every 30s —
  // so order, bar and percentage all move as soon as a new vote lands.
  const rows = rankCandidates(
    question.options.map((o) => {
      const found = agg.choiceCounts.find(
        (c) => c.questionId === question.id && c.optionId === o.id
      );
      // Absent row = true 0; threshold 1 means a present row is publishable.
      const votes = found ? (found.suppressed ?? 0) : 0;
      return { label: optionLabel(o, lang), votes };
    })
  );
  const total = agg.acceptedCount;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <span className="inline-flex items-center rounded-full border border-office-orange/40 px-3 py-1 text-xs font-bold uppercase tracking-wide text-office-orange">
          {poll.status === "live"
            ? lang === "sw" ? "Kura inaendelea" : "Voting open"
            : poll.status}
        </span>
        {live && (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-civic-orange/10 px-3 py-1 text-xs font-bold text-civic-orange" role="status">
            <span aria-hidden="true" className="inline-block h-2 w-2 animate-pulse rounded-full bg-civic-orange" />
            {lang === "sw" ? "Moja kwa moja" : "Live"}
          </span>
        )}
      </div>
      <div>
        <h2 className="text-lg font-extrabold text-nairobi-deep dark:text-warm-sand">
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
      {/* Candidates always render — including before the first vote, so the
          ballot is visible immediately rather than an empty "no responses"
          placeholder. Votes stay 0 until residents vote. */}
      <ol className="card divide-y divide-stone-100 dark:divide-white/10 !p-0">
        {rows.map((r, i) => (
          <li key={r.label} className="flex items-center gap-3 p-3">
            <span aria-hidden="true" className="w-6 shrink-0 text-center text-lg font-extrabold text-stone-300">
              {i + 1}
            </span>
            <CandidateThumb label={r.label} sources={candidateImageSources(r.label)} />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-bold text-nairobi-deep dark:text-warm-sand">{r.label}</p>
              <div
                className="mt-1 h-2 overflow-hidden rounded-full bg-stone-100 dark:bg-white/10"
                role="img"
                aria-label={`${r.label}: ${r.votes} votes, ${formatShare(r.share)}`}
              >
                <div
                  className="h-full rounded-full bg-office-orange transition-[width]"
                  style={{ width: `${r.barPct}%` }}
                />
              </div>
              <p className="mt-1 text-xs text-muted-stone">
                {r.votes} {r.votes === 1 ? (lang === "sw" ? "kura" : "vote") : lang === "sw" ? "kura" : "votes"}
              </p>
            </div>
            <span className="shrink-0 text-sm font-extrabold text-office-orange">{formatShare(r.share)}</span>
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
          <div key={s.en} className="rounded-xl bg-stone-50 p-3 text-center dark:bg-white/5">
            <p className="text-xl font-extrabold text-nairobi-deep dark:text-warm-sand">{s.v}</p>
            <p className="mt-1 text-[11px] font-semibold uppercase tracking-wide text-muted-stone">
              {lang === "sw" ? s.sw : s.en}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}
