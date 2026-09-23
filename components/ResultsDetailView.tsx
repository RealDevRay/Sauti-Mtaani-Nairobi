"use client";
import Link from "next/link";
import { type Poll } from "@/lib/polls";
import { pollTitle, questionPrompt } from "@/lib/poll-lang";
import type { PollAggregate } from "@/lib/aggregates";
import { ResultsCharts } from "@/components/ResultsCharts";
import { ResultsExplainer } from "@/components/ResultsExplainer";
import { t } from "@/lib/i18n";
import { useLang } from "@/lib/use-lang";

export function ResultsDetailView({ poll, agg }: { poll: Poll; agg: PollAggregate | null }) {
  const [lang] = useLang();
  return (
    <>
      <Link href="/results" className="text-sm font-semibold underline">
        {t(lang, "results.backToAll")}
      </Link>
      <h1 className="text-2xl font-extrabold text-nairobi-deep">{pollTitle(poll, lang)}</h1>
      <p className="text-sm text-muted-stone">
        {agg
          ? t(lang, "results.acceptedResponses", { n: agg.acceptedCount })
          : t(lang, "results.acceptedResponsesUnknown")}
      </p>
      {agg && agg.acceptedCount === 0 && (
        <div className="card text-sm">
          <p className="font-semibold">{t(lang, "results.beFirst")}</p>
          <Link href={`/polls/${poll.id}`} className="btn-primary mt-3">
            {t(lang, "results.takePart")}
          </Link>
        </div>
      )}
      {agg ? (
        <>
          <ResultsExplainer pollId={poll.id} />
          <ResultsCharts poll={poll} aggregate={agg} />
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
    </>
  );
}
