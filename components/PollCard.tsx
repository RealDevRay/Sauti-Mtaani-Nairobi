"use client";
import { type Poll } from "@/lib/polls";
import { pollDescription, pollTitle } from "@/lib/poll-lang";
import Link from "next/link";
import { t } from "@/lib/i18n";
import { useLang } from "@/lib/use-lang";

export function PollCard({ poll }: { poll: Poll }) {
  const [lang] = useLang();
  const isNgaaf = poll.ngaaf || poll.id.startsWith("3333");
  const statusKey =
    poll.status === "live" ? "pollcard.statusLive" : poll.status === "closed" ? "pollcard.statusClosed" : "pollcard.statusDraft";
  return (
    <article
      className={`card transition-shadow hover:shadow-md ${isNgaaf ? "border-l-4 border-l-ngaaf-pink" : "border-l-4 border-l-civic-green"}`}
    >
      {isNgaaf && (
        <p className="mb-2 inline-block rounded-full bg-ngaaf-pink/10 px-3 py-1 text-xs font-bold text-ngaaf-pink">
          NGAAF Nairobi County
        </p>
      )}
      {poll.isPerennial && (
        <p className="mb-2 inline-block rounded-full bg-civic-green/10 px-3 py-1 text-xs font-bold text-civic-green">
          {t(lang, "pollcard.openAllYear")}
        </p>
      )}
      <h2 className="text-lg font-bold text-nairobi-deep dark:text-warm-sand">{pollTitle(poll, lang)}</h2>
      <p className="mt-1 text-sm text-muted-stone">{pollDescription(poll, lang)}</p>
      <p className="mt-1 text-sm text-muted-stone">
        {t(lang, "pollcard.questionsStatus", { n: poll.questions.length, status: t(lang, statusKey) })}
      </p>
      <div className="mt-4 flex flex-col gap-2 sm:flex-row">
        <Link href={`/polls/${poll.id}`} className="btn-primary">
          {t(lang, "pollcard.takePart")}
        </Link>
        <Link href={`/results/${poll.id}`} className="btn-secondary">
          {t(lang, "pollcard.liveResults")}
        </Link>
      </div>
    </article>
  );
}
