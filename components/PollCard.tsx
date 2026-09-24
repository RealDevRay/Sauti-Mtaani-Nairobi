"use client";
import { useEffect, useState } from "react";
import { type Poll } from "@/lib/polls";
import { pollDescription, pollTitle } from "@/lib/poll-lang";
import Link from "next/link";
import { t } from "@/lib/i18n";
import { useLang } from "@/lib/use-lang";
import { pollHref, resultsHref } from "@/lib/poll-slug";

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
      className={`card transition-shadow hover:shadow-md ${isNgaaf ? "border-l-4 border-l-ngaaf-pink" : "border-l-4 border-l-civic-orange"}`}
    >
      {isNgaaf && (
        <p className="mb-2 inline-block rounded-full bg-ngaaf-pink/10 px-3 py-1 text-xs font-bold text-ngaaf-pink">
          {lang === "sw" ? "NGAAF Kaunti ya Nairobi" : "NGAAF Nairobi County"}
        </p>
      )}
      {poll.isPerennial && (
        <p className="mb-2 inline-block rounded-full bg-civic-orange/10 px-3 py-1 text-xs font-bold text-civic-orange">
          {t(lang, "pollcard.openAllYear")}
        </p>
      )}
      <div className="flex flex-wrap items-center gap-2">
        <h2 className="text-lg font-bold text-nairobi-deep dark:text-warm-sand">{pollTitle(poll, lang)}</h2>
        {done && (
          <span className="rounded-full bg-civic-orange/10 px-2.5 py-0.5 text-xs font-bold text-civic-orange">
            {t(lang, "pollcard.done")}
          </span>
        )}
      </div>
      <p className="mt-1 text-sm text-muted-stone">{pollDescription(poll, lang)}</p>
      <p className="mt-1 text-sm text-muted-stone">
        {t(
          lang,
          poll.questions.length === 1 ? "pollcard.questionsStatusOne" : "pollcard.questionsStatus",
          { n: poll.questions.length, status: t(lang, statusKey) }
        )}
      </p>
      <div className="mt-4 flex flex-col gap-2 sm:flex-row">
        <Link href={pollHref(poll)} className="btn-primary">
          {t(lang, "pollcard.takePart")}
        </Link>
        <Link href={resultsHref(poll)} className="btn-secondary">
          {t(lang, "pollcard.liveResults")}
        </Link>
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
