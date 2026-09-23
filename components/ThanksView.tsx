"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { t } from "@/lib/i18n";
import { useLang } from "@/lib/use-lang";

/** Visible done state after a server-confirmed submission. */
export function ThanksView({ pollId, pollSlug }: { pollId: string; pollSlug?: string }) {
  const [lang] = useLang();
  // The thanks URL is guessable — only celebrate when this browser actually
  // holds the participation receipt; otherwise route back to the poll.
  const [confirmed, setConfirmed] = useState<boolean | null>(null);
  useEffect(() => {
    try {
      setConfirmed(Boolean(localStorage.getItem(`smn_receipt_${pollId}`)));
    } catch {
      setConfirmed(true);
    }
  }, [pollId]);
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
      <p className="text-4xl" aria-hidden="true">✓</p>
      <h1 className="mt-2 text-2xl font-extrabold text-nairobi-deep dark:text-warm-sand">
        {t(lang, "thanks.heading")}
      </h1>
      <p className="mt-2 text-sm text-muted-stone">{t(lang, "thanks.body")}</p>
      <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:justify-center">
        <Link href={`/results/${pollSlug ?? pollId}`} className="btn-primary">
          {t(lang, "thanks.viewResults")}
        </Link>
        <Link href="/polls" className="btn-secondary">
          {t(lang, "thanks.morePolls")}
        </Link>
      </div>
    </div>
  );
}
