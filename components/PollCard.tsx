"use client";
import { useEffect, useState } from "react";
import { type Poll } from "@/lib/polls";
import { pollDescription, pollTitle } from "@/lib/poll-lang";
import Link from "next/link";
import { t } from "@/lib/i18n";
import { useLang } from "@/lib/use-lang";
import { pollHref, resultsHref, pollSlug } from "@/lib/poll-slug";
import { FEATURED_POLL_ID } from "@/lib/featured-poll";
import { PollShareButton } from "./PollShareButton";

function StatusBadge({
  children,
  tone,
}: {
  children: React.ReactNode;
  tone: "ngaaf" | "neutral" | "live" | "done";
}) {
  const classes = {
    ngaaf: "border-pink-200 bg-pink-50 text-pink-900 dark:border-pink-800 dark:bg-pink-950/40 dark:text-pink-300",
    neutral: "border-border-subtle bg-surface-muted text-text-primary dark:border-white/15 dark:bg-white/10 dark:text-warm-sand",
    live: "border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300",
    done: "border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300",
  }[tone];
  return (
    <span className={`inline-flex items-center rounded border px-2 py-0.5 text-[11px] font-semibold ${classes}`}>
      {children}
    </span>
  );
}

export function PollCard({ poll }: { poll: Poll }) {
  const [lang] = useLang();
  const [done, setDone] = useState(false);
  useEffect(() => {
    try {
      setDone(Boolean(localStorage.getItem(`smn_receipt_${poll.id}`)));
    } catch {
      /* ignore */
    }
  }, [poll.id]);
  const isFeatured = poll.id === FEATURED_POLL_ID;
  const isNgaaf = poll.ngaaf || poll.id.startsWith("3333");
  const statusKey =
    poll.status === "live" ? "pollcard.statusLive" : poll.status === "closed" ? "pollcard.statusClosed" : "pollcard.statusDraft";

  return (
    <article
      className={`card transition-colors hover:border-stone-300 dark:hover:border-white/20 ${
        isFeatured ? "border-l-4 border-l-civic-orange ring-1 ring-civic-orange/20" : "border-border-subtle"
      }`}
    >
      <div className="mb-2 flex flex-wrap items-center gap-2">
        {isFeatured && (
          <StatusBadge tone="neutral">
            {lang === "sw" ? "Kura kuu · Kitaifa" : "Featured · National"}
          </StatusBadge>
        )}
        {poll.status === "live" && (
          <StatusBadge tone="live">{t(lang, statusKey)}</StatusBadge>
        )}
        {poll.status !== "live" && (
          <StatusBadge tone="neutral">{t(lang, statusKey)}</StatusBadge>
        )}
        {isNgaaf && (
          <StatusBadge tone="ngaaf">
            {lang === "sw" ? "NGAAF Kaunti ya Nairobi" : "NGAAF Nairobi County"}
          </StatusBadge>
        )}
        {poll.isPerennial && <StatusBadge tone="neutral">{t(lang, "pollcard.openAllYear")}</StatusBadge>}
        {done && (
          <StatusBadge tone="done">
            {lang === "sw" ? "Ulishiriki" : "You participated"}
          </StatusBadge>
        )}
      </div>
      <h2 className="font-serif text-lg font-bold leading-snug text-nairobi-deep dark:text-warm-sand sm:text-xl">
        {pollTitle(poll, lang)}
      </h2>
      <p className="mt-2 text-sm leading-relaxed text-text-secondary">{pollDescription(poll, lang)}</p>
      <p className="mt-1 text-xs text-text-secondary">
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
        <p className="mt-2 text-xs text-text-secondary">
          {lang === "sw"
            ? "Mara ya kwanza? Utaona ukurasa mfupi wa idhini na usajili wa kata kwanza."
            : "First time? You'll see a quick consent + ward setup first."}
        </p>
      )}
    </article>
  );
}