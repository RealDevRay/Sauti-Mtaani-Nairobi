"use client";
import { t } from "@/lib/i18n";
import type { Poll } from "@/lib/polls";

export function RankingHeader({
  poll,
  lang,
  acceptedCount,
  live,
}: {
  poll: Poll;
  lang: "en" | "sw";
  acceptedCount: number;
  live?: boolean;
}) {
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        <span className="inline-flex items-center rounded border border-office-orange/50 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-office-orange">
          {poll.status === "live"
            ? lang === "sw"
              ? "Kura inaendelea"
              : "Voting open"
            : poll.status}
        </span>
        {live ? (
          <span
            className="inline-flex items-center gap-1.5 rounded border border-emerald-200 bg-emerald-50/80 px-2 py-0.5 text-xs font-medium text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300"
            role="status"
          >
            <span aria-hidden="true" className="inline-block h-1.5 w-1.5 rounded-full bg-emerald-700 dark:bg-emerald-400" />
            {lang === "sw" ? "Moja kwa moja" : "Live"}
          </span>
        ) : null}
      </div>
      <h2 className="font-serif text-xl font-bold tracking-tight text-nairobi-deep dark:text-warm-sand sm:text-2xl">
        {lang === "sw" ? "Viwango vya moja kwa moja" : "Live rankings"}
      </h2>
      <p className="text-sm text-text-secondary dark:text-stone-400">
        {t(lang, "results.acceptedResponses", { n: acceptedCount })}
        {" · "}
        {lang === "sw"
          ? "Majibu ya hiari ya uchunguzi mtandaoni — si uchaguzi rasmi."
          : "Voluntary online survey responses — not an official election."}
      </p>
    </div>
  );
}