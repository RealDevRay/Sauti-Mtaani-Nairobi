"use client";
import Link from "next/link";
import { t } from "@/lib/i18n";
import { useLang } from "@/lib/use-lang";

/** Visible done state after a server-confirmed submission. */
export function ThanksView({ pollId }: { pollId: string }) {
  const [lang] = useLang();
  return (
    <div className="card text-center" role="status">
      <p className="text-4xl" aria-hidden="true">✓</p>
      <h1 className="mt-2 text-2xl font-extrabold text-nairobi-deep dark:text-warm-sand">
        {t(lang, "thanks.heading")}
      </h1>
      <p className="mt-2 text-sm text-muted-stone">{t(lang, "thanks.body")}</p>
      <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:justify-center">
        <Link href={`/results/${pollId}`} className="btn-primary">
          {t(lang, "thanks.viewResults")}
        </Link>
        <Link href="/polls" className="btn-secondary">
          {t(lang, "thanks.morePolls")}
        </Link>
      </div>
    </div>
  );
}
