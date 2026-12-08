"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { type Poll } from "@/lib/polls";
import { pollTitle, questionPrompt } from "@/lib/poll-lang";
import type { PollAggregate } from "@/lib/aggregates";
import { ResultsCharts } from "@/components/ResultsCharts";
import { ResultsExplainer } from "@/components/ResultsExplainer";
import { LiveRanking } from "@/components/LiveRanking";
import { t } from "@/lib/i18n";
import { useLang } from "@/lib/use-lang";
import { pollHref, pollSlug } from "@/lib/poll-slug";
import { getPollSnippet } from "@/lib/poll-snippets";
import { PollShareButton } from "./PollShareButton";
import { PageContextNav } from "@/components/PageContextNav";
import { NATIONAL_PERFORMANCE_POLL_ID } from "@/lib/national-constants";

function ageLabel(updatedAt: number | null, now: number, lang: "en" | "sw"): string {
  if (updatedAt === null) return lang === "sw" ? "Moja kwa moja" : "Live";
  const s = Math.max(0, Math.round((now - updatedAt) / 1000));
  if (s < 10) return lang === "sw" ? "Moja kwa moja · sasa hivi" : "Live · just now";
  if (s < 60) return lang === "sw" ? `Moja kwa moja · sekunde ${s} zilizopita` : `Live · ${s}s ago`;
  return lang === "sw"
    ? `Moja kwa moja · dakika ${Math.floor(s / 60)} zilizopita`
    : `Live · ${Math.floor(s / 60)}m ago`;
}

export interface RemainingPollSummary {
  id: string;
  slug: string;
  title: string;
  titleSw?: string;
}

export function ResultsDetailView({
  poll,
  agg,
  threshold = 1,
  live = false,
  updatedAt = null,
  refreshFailed = false,
  refreshOffline = false,
  onRetry,
  remainingPolls = [],
}: {
  poll: Poll;
  agg: PollAggregate | null;
  threshold?: number;
  live?: boolean;
  updatedAt?: number | null;
  refreshFailed?: boolean;
  refreshOffline?: boolean;
  onRetry?: () => void;
  remainingPolls?: RemainingPollSummary[];
}) {
  const [lang] = useLang();
  // Your participation, remembered on revisit: the receipt is written only on
  // server-confirmed success (or a duplicate block), never speculatively.
  const [voted, setVoted] = useState(false);
  const [nextPoll, setNextPoll] = useState<RemainingPollSummary | null>(null);

  useEffect(() => {
    try {
      setVoted(Boolean(localStorage.getItem(`smn_receipt_${poll.id}`)));
      const next = remainingPolls.find((p) => !localStorage.getItem(`smn_receipt_${p.id}`)) ?? null;
      setNextPoll(next);
    } catch {
      setNextPoll(remainingPolls[0] ?? null);
    }
  }, [poll.id, remainingPolls]);
  // Ticks the "Xs ago" label without refetching.
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!live) return;
    const id = setInterval(() => setNow(Date.now()), 15000);
    return () => clearInterval(id);
  }, [live]);

  const remaining = agg ? Math.max(0, threshold - agg.acceptedCount) : 0;
  // Single-question candidate polls get the ranked leaderboard treatment
  // (vote bars + shares + stat cards); everything else keeps the charts view.
  const isRankingPoll =
    poll.questions.length === 1 && poll.questions[0]?.type === "single_choice";
  const isNational = poll.id === NATIONAL_PERFORMANCE_POLL_ID || poll.scope === "national";

  return (
    <>
      <div className="mb-3 flex flex-wrap items-start justify-between gap-3">
        <PageContextNav
          backFallback={isNational ? "/women-representatives/results" : "/results"}
          extra={
            isNational
              ? [
                  { href: "/women-representatives", labelEn: "Women Reps 2026", labelSw: "Wanawake 2026" },
                  { href: "/women-representatives/poll", labelEn: "Rate performance", labelSw: "Tathmini" },
                ]
              : [{ href: "/polls", labelEn: "Polls", labelSw: "Kura" }]
          }
        />
        <PollShareButton title={pollTitle(poll, lang)} slug={pollSlug(poll.id, poll.title)} />
      </div>
      <div className="flex flex-wrap items-center gap-2.5">
        <h1 className="font-serif text-2xl font-bold tracking-tight text-nairobi-deep dark:text-warm-sand sm:text-3xl">
          {pollTitle(poll, lang)}
        </h1>
        {live && agg && (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300" role="status">
            <span aria-hidden="true" className="inline-block h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-600" />
            {ageLabel(updatedAt, now, lang)}
          </span>
        )}
        {voted && (
          <span className="inline-flex items-center gap-1 rounded border border-nairobi-deep bg-nairobi-deep px-2.5 py-0.5 text-xs font-medium text-white">
            <span aria-hidden="true">✓</span> {lang === "sw" ? "Ulishiriki" : "You voted"}
          </span>
        )}
      </div>
      {voted && nextPoll && (
        <div className="flex flex-col gap-2 rounded-lg border border-stone-200 bg-stone-50/70 p-4 dark:border-white/10 dark:bg-white/5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-muted-stone">
              {t(lang, "thanks.nextPollBadge")}
            </p>
            <p className="font-serif font-bold text-nairobi-deep dark:text-warm-sand">
              {lang === "sw" ? (nextPoll.titleSw ?? nextPoll.title) : nextPoll.title}
            </p>
          </div>
          <Link
            href={`/polls/${nextPoll.slug}`}
            className="btn-primary self-start whitespace-nowrap text-sm sm:self-auto"
          >
            {t(lang, "thanks.nextPoll")} →
          </Link>
        </div>
      )}
      <p className="text-sm text-muted-stone">
        {agg
          ? t(lang, "results.acceptedResponses", { n: agg.acceptedCount })
          : t(lang, "results.acceptedResponsesUnknown")}
      </p>
      {agg && agg.acceptedCount === 0 && (
        <div className="card text-sm">
          <p className="font-semibold">{t(lang, "results.beFirst")}</p>
          <Link href={pollHref(poll)} className="btn-primary mt-3">
            {t(lang, "results.takePart")}
          </Link>
        </div>
      )}
      {agg && agg.acceptedCount > 0 && remaining > 0 && (
        <div className="card border-l-4 border-l-office-orange text-sm" role="status">
          <p className="font-semibold">
            {lang === "sw"
              ? `Majibu ${remaining} zaidi yanahitajika kabla ya kuchapisha muhtasari wa kila chaguo (kikomo cha faragha: ${threshold}).`
              : `${remaining} more response${remaining === 1 ? "" : "s"} needed before per-option breakdowns can publish (privacy threshold: ${threshold}).`}
          </p>
          <p className="mt-1 text-muted-stone">
            {lang === "sw" ? "Jumla hapo juu ni kamili — ni mgawanyo wa kina unaosubiri." : "The total above is exact — only the detailed splits are waiting."}
          </p>
        </div>
      )}
      {refreshFailed && agg && (
        <p role="status" className="rounded-md border border-border-subtle bg-surface-muted/80 px-3 py-2 text-xs text-text-secondary dark:border-white/10 dark:bg-white/5">
          {refreshOffline
            ? lang === "sw"
              ? "Hatuwezi kufikia hifadhidata kwa sasa — unaona matokeo ya mwisho yaliyopakiwa."
              : "Results service is temporarily unavailable — showing the last loaded figures."
            : lang === "sw"
              ? "Ubora wa mtandao umeshuka — unaona takwimu za hivi punde zilizopakiwa."
              : "Auto-refresh failed — showing the latest loaded figures."}{" "}
          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="font-semibold text-nairobi-deep underline hover:text-civic-orange dark:text-warm-sand"
            >
              {lang === "sw" ? "Jaribu tena" : "Retry now"}
            </button>
          )}
        </p>
      )}
      {agg ? (
        <>
          <ResultsExplainer pollId={poll.id} />
          {isRankingPoll ? (
            <>
              <LiveRanking poll={poll} agg={agg} live={live} updatedAt={updatedAt} />
              {/* Full per-option table below the leaderboard so residents and
                  staff also get the exact counts behind the bars. */}
              <ResultsCharts poll={poll} aggregate={agg} />
            </>
          ) : (
            <ResultsCharts poll={poll} aggregate={agg} />
          )}
        </>
      ) : (
        <div className="card text-sm">
          {t(lang, "results.unavailable")}
          <ul className="mt-3 list-disc space-y-1 pl-5">
            {poll.questions.map((q) => (
              <li key={q.id}>{questionPrompt(q, lang)}</li>
            ))}
          </ul>
        </div>
      )}

      {nextPoll && (
        <div className="card mt-8 border-l-4 border-l-civic-orange !p-4 sm:!p-5">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-civic-orange">
            {getPollSnippet(nextPoll.id, lang).badge}
          </p>
          <h2 className="mt-1.5 font-serif text-lg font-bold text-nairobi-deep dark:text-warm-sand">
            {lang === "sw" ? (nextPoll.titleSw ?? nextPoll.title) : nextPoll.title}
          </h2>
          <p className="mt-1 text-sm leading-relaxed text-muted-stone font-medium">
            {getPollSnippet(nextPoll.id, lang).snippet}
          </p>
          <div className="mt-5">
            <Link href={`/polls/${nextPoll.slug}`} className="btn-primary inline-flex items-center gap-2">
              <svg aria-hidden="true" viewBox="0 0 20 20" fill="currentColor" className="h-5 w-5">
                <path
                  fillRule="evenodd"
                  d="M3 10a.75.75 0 01.75-.75h10.638L10.23 5.29a.75.75 0 111.04-1.08l5.5 5.25a.75.75 0 010 1.08l-5.5 5.25a.75.75 0 11-1.04-1.08l4.158-3.96H3.75A.75.75 0 013 10z"
                  clipRule="evenodd"
                />
              </svg>
              <span>{getPollSnippet(nextPoll.id, lang).action} →</span>
            </Link>
          </div>
        </div>
      )}
    </>
  );
}
