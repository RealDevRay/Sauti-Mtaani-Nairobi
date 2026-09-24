"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { t } from "@/lib/i18n";
import { useLang } from "@/lib/use-lang";

export interface RemainingPollSummary {
  id: string;
  slug: string;
  title: string;
  titleSw?: string;
}

/** Visible done state after a server-confirmed submission. */
export function ThanksView({
  pollId,
  pollSlug,
  remainingPolls = [],
}: {
  pollId: string;
  pollSlug?: string;
  remainingPolls?: RemainingPollSummary[];
}) {
  const [lang] = useLang();
  // The thanks URL is guessable — only celebrate when this browser actually
  // holds the participation receipt; otherwise route back to the poll.
  const [confirmed, setConfirmed] = useState<boolean | null>(null);
  const [nextPoll, setNextPoll] = useState<RemainingPollSummary | null>(null);

  useEffect(() => {
    try {
      setConfirmed(Boolean(localStorage.getItem(`smn_receipt_${pollId}`)));
      // Next chronological poll that has not yet been answered in this browser
      const next = remainingPolls.find((p) => !localStorage.getItem(`smn_receipt_${p.id}`)) ?? null;
      setNextPoll(next);
    } catch {
      setConfirmed(true);
      setNextPoll(remainingPolls[0] ?? null);
    }
  }, [pollId, remainingPolls]);

  if (confirmed === null) {
    return (
      <div className="card text-center" role="status">
        <p className="text-sm text-muted-stone">…</p>
      </div>
    );
  }
  if (!confirmed) {
    return (
      <div className="card text-center">
        <h1 className="text-xl font-extrabold text-nairobi-deep dark:text-warm-sand">
          {lang === "sw" ? "Bado hujashiriki kura hii" : "You haven't taken this poll yet"}
        </h1>
        <p className="mt-2 text-sm text-muted-stone">
          {lang === "sw" ? "Jibu maswali kwanza — majibu yako yakipokelewa utaona ukurasa huu." : "Answer the questions first — you'll land here once your answers are received."}
        </p>
        <Link href={`/polls/${pollSlug ?? pollId}`} className="btn-primary mt-5">
          {t(lang, "results.takePart")}
        </Link>
      </div>
    );
  }
  return (
    <div className="card text-center" role="status">
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
        <svg aria-hidden="true" viewBox="0 0 20 20" fill="currentColor" className="h-8 w-8">
          <path
            fillRule="evenodd"
            d="M16.704 4.153a.75.75 0 01.143 1.052l-8 10.5a.75.75 0 01-1.127.075l-4.5-4.5a.75.75 0 011.06-1.06l3.894 3.893 7.48-9.817a.75.75 0 011.05-.143z"
            clipRule="evenodd"
          />
        </svg>
      </div>
      <h1 className="mt-4 text-2xl font-extrabold text-nairobi-deep dark:text-warm-sand">
        {t(lang, "thanks.heading")}
      </h1>
      <p className="mt-2 text-sm text-muted-stone">{t(lang, "thanks.body")}</p>

      {nextPoll ? (
        <div className="mt-6 rounded-xl border-2 border-civic-orange/30 bg-gradient-to-br from-civic-orange/5 via-warm-sand/40 to-transparent p-5 text-left shadow-sm dark:border-civic-orange/40 dark:bg-white/5 sm:p-6">
          <div className="flex items-center gap-2">
            <span className="rounded-full bg-civic-orange px-3 py-0.5 text-xs font-bold text-white shadow-sm">
              {lang === "sw" ? "Hatua ya 2: Masuala ya Kaunti" : "Civic Follow-Through · Step 2"}
            </span>
          </div>
          <h2 className="mt-2.5 text-lg font-bold text-nairobi-deep dark:text-warm-sand">
            {lang === "sw" ? (nextPoll.titleSw ?? nextPoll.title) : nextPoll.title}
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-muted-stone">
            {lang === "sw"
              ? "Umekamilisha kura ya uwakilishi! Sasa toa maoni yako kuhusu vipaumbele vya maendeleo, huduma za jamii na mipango ya NGAAF katika wodi yako."
              : "Your leadership preference is locked in! Now help shape county priorities, community projects, and public bursaries in your ward."}
          </p>

          <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center">
            <Link href={`/polls/${nextPoll.slug}`} className="btn-primary flex-1 justify-center py-3 text-center">
              <svg aria-hidden="true" viewBox="0 0 20 20" fill="currentColor" className="mr-2 h-5 w-5">
                <path
                  fillRule="evenodd"
                  d="M3 10a.75.75 0 01.75-.75h10.638L10.23 5.29a.75.75 0 111.04-1.08l5.5 5.25a.75.75 0 010 1.08l-5.5 5.25a.75.75 0 11-1.04-1.08l4.158-3.96H3.75A.75.75 0 013 10z"
                  clipRule="evenodd"
                />
              </svg>
              {lang === "sw" ? `Endelea: ${nextPoll.titleSw ?? nextPoll.title}` : `Answer Next: ${nextPoll.title}`}
            </Link>
            <Link href={`/results/${pollSlug ?? pollId}`} className="btn-secondary justify-center py-3 text-center">
              <svg aria-hidden="true" viewBox="0 0 20 20" fill="currentColor" className="mr-2 h-5 w-5">
                <path d="M15.5 2A1.5 1.5 0 0014 3.5v13a1.5 1.5 0 001.5 1.5h1a1.5 1.5 0 001.5-1.5v-13A1.5 1.5 0 0016.5 2h-1zM9.5 6A1.5 1.5 0 008 7.5v9A1.5 1.5 0 009.5 18h1a1.5 1.5 0 001.5-1.5v-9A1.5 1.5 0 0010.5 6h-1zM3.5 10A1.5 1.5 0 002 11.5v5A1.5 1.5 0 003.5 18h1A1.5 1.5 0 006 16.5v-5A1.5 1.5 0 004.5 10h-1z" />
              </svg>
              {t(lang, "thanks.viewResults")}
            </Link>
          </div>
        </div>
      ) : (
        <div className="mt-6 rounded-xl border border-stone-200 bg-warm-sand/50 p-5 text-center dark:border-white/10 dark:bg-white/5 sm:p-6">
          <p className="text-sm font-semibold text-nairobi-deep dark:text-warm-sand">
            {t(lang, "thanks.allDonePrompt")}
          </p>
          <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:justify-center">
            <Link href={`/results/${pollSlug ?? pollId}`} className="btn-primary text-center">
              {t(lang, "thanks.viewResults")}
            </Link>
            <Link href="/results" className="btn-secondary text-center">
              {t(lang, "thanks.allResults")}
            </Link>
          </div>
        </div>
      )}

      <div className="mt-5">
        <Link href="/polls" className="text-xs font-semibold text-muted-stone underline hover:text-nairobi-deep dark:hover:text-warm-sand">
          {t(lang, "thanks.browseAll")}
        </Link>
      </div>
    </div>
  );
}
