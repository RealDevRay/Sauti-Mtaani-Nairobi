"use client";
import { useEffect, useState } from "react";
import { type Poll } from "@/lib/polls";
import { pollDescription, pollTitle } from "@/lib/poll-lang";
import Link from "next/link";
import { t } from "@/lib/i18n";
import { useLang } from "@/lib/use-lang";
import { pollHref, resultsHref, pollSlug } from "@/lib/poll-slug";
import { PollShareButton } from "./PollShareButton";

export function PollCard({ poll }: { poll: Poll }) {
  const [lang] = useLang();
  // Done state is a local participation receipt, not server data — read after
  // mount to avoid a hydration mismatch with server rendering.
  const [done, setDone] = useState(false);
  useEffect(() => {
    try {
      setDone(Boolean(localStorage.getItem(`smn_receipt_${poll.id}`)));
    } catch { /* ignore */ }
  }, [poll.id]);
  const isNgaaf = poll.ngaaf || poll.id.startsWith("3333");
  const statusKey =
    poll.status === "live" ? "pollcard.statusLive" : poll.status === "closed" ? "pollcard.statusClosed" : "pollcard.statusDraft";
  return (
    <article
      className="card transition-all hover:border-stone-300 hover:shadow-md dark:hover:border-white/20"
    >
      <div className="mb-2 flex flex-wrap items-center gap-2">
        {isNgaaf && (
          <span className="rounded-full border border-pink-200 bg-pink-50 px-2.5 py-0.5 text-[11px] font-bold text-pink-700 dark:border-pink-800 dark:bg-pink-950/40 dark:text-pink-300">
            {lang === "sw" ? "NGAAF Kaunti ya Nairobi" : "NGAAF Nairobi County"}
          </span>
        )}
        {poll.isPerennial && (
          <span className="rounded-full border border-stone-200 bg-stone-100 px-2.5 py-0.5 text-[11px] font-bold text-stone-700 dark:border-white/15 dark:bg-white/10 dark:text-warm-sand">
            {t(lang, "pollcard.openAllYear")}
          </span>
        )}
        {done && (
          <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300">
            ✓ {t(lang, "pollcard.done")}
          </span>
        )}
      </div>
      <h2 className="font-serif text-xl font-bold tracking-tight text-nairobi-deep dark:text-warm-sand">
        {pollTitle(poll, lang)}
      </h2>
      <p className="mt-1 text-sm text-muted-stone">{pollDescription(poll, lang)}</p>
      <p className="mt-1 text-sm text-muted-stone">
        {t(
          lang,
          poll.questions.length === 1 ? "pollcard.questionsStatusOne" : "pollcard.questionsStatus",
          { n: poll.questions.length, status: t(lang, statusKey) }
        )}
      </p>
      <div className="mt-4 flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-col gap-2 sm:flex-row">
          <Link href={pollHref(poll)} className="btn-primary">
            {t(lang, "pollcard.takePart")}
          </Link>
          <Link href={resultsHref(poll)} className="btn-secondary">
            {t(lang, "pollcard.liveResults")}
          </Link>
        </div>
        <PollShareButton title={pollTitle(poll, lang)} slug={pollSlug(poll.id, poll.title)} variant="compact" />
      </div>
      {!done && (
        <p className="mt-2 text-xs text-muted-stone">
          {lang === "sw"
            ? "Mara ya kwanza? Utaona ukurasa mfupi wa idhini na usajili wa kata kwanza."
            : "First time? You'll see a quick consent + ward setup first."}
        </p>
      )}
    </article>
  );
}
