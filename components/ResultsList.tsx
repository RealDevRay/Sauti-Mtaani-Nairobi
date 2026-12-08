"use client";
import Link from "next/link";
import { type Poll } from "@/lib/polls";
import { pollTitle } from "@/lib/poll-lang";
import { t } from "@/lib/i18n";
import { useLang } from "@/lib/use-lang";

export interface ResultsListItem {
  poll: Poll;
  count: number | null;
}

function ResultsCard({ item }: { item: ResultsListItem }) {
  const [lang] = useLang();
  return (
    <article className="card border-border-subtle">
      <h2 className="font-serif text-lg font-bold text-nairobi-deep dark:text-warm-sand">{pollTitle(item.poll, lang)}</h2>
      <p className="mt-1 text-sm text-text-secondary">
        {item.count === null
          ? t(lang, "results.acceptedResponsesUnknown")
          : t(lang, "results.acceptedResponses", { n: item.count })}
      </p>
      <Link href={`/results/${item.poll.id}`} className="btn-secondary mt-3">
        {t(lang, "results.viewBreakdown")}
      </Link>
    </article>
  );
}

export function ResultsList({ items }: { items: ResultsListItem[] }) {
  const [lang] = useLang();
  return (
    <>
      <h1 className="font-serif text-2xl font-bold text-nairobi-deep dark:text-warm-sand">{t(lang, "results.heading")}</h1>
      <p className="text-sm leading-relaxed text-text-secondary">{t(lang, "results.privacyBody")}</p>
      {items.map((item) => (
        <ResultsCard key={item.poll.id} item={item} />
      ))}
    </>
  );
}
