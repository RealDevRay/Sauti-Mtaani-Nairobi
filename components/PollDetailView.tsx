"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { type Poll } from "@/lib/polls";
import { pollDescription, pollTitle } from "@/lib/poll-lang";
import { pollSlug } from "@/lib/poll-slug";
import { isNationalPerformancePoll } from "@/lib/national-constants";
import { resultsHref } from "@/lib/poll-slug";
import { PollForm } from "@/components/PollForm";
import { PollShareButton } from "@/components/PollShareButton";
import { NationalBallotShareStrip } from "@/components/NationalBallotShareStrip";
import { PageContextNav } from "@/components/PageContextNav";
import { t } from "@/lib/i18n";
import { useLang } from "@/lib/use-lang";

export interface RemainingPollSummary {
  id: string;
  slug: string;
  title: string;
  titleSw?: string;
}

export function PollDetailView({
  poll,
  canonicalSlug,
  remainingPolls = [],
  hasReceipt = false,
}: {
  poll: Poll;
  canonicalSlug?: string;
  remainingPolls?: RemainingPollSummary[];
  hasReceipt?: boolean;
}) {
  const [lang] = useLang();
  const router = useRouter();
  const [checking, setChecking] = useState(!hasReceipt);
  const slugRef = canonicalSlug ?? pollSlug(poll.id, poll.title);

  // Consent and registration always come first for unvoted residents: unregistered
  // residents (no voter id) go to /consent (or /register if already consented) with
  // this poll as ?next= before they ever see the questions. Residents who already voted
  // bypass this and see their confirmed status immediately.
  useEffect(() => {
    if (hasReceipt) {
      setChecking(false);
      return;
    }
    (async () => {
      try {
        const res = await fetch("/api/voter/status", { credentials: "same-origin" });
        const data = (await res.json()) as { phase?: string };
        const nextPath = `/polls/${slugRef}`;
        const needsNationalRegister = isNationalPerformancePoll(poll);
        const scopeQ = needsNationalRegister ? "&scope=national" : "";
        if (data.phase === "none") {
          router.replace(`/consent?next=${encodeURIComponent(nextPath)}${scopeQ}`);
          return;
        }
        if (data.phase === "consented") {
          router.replace(`/register?next=${encodeURIComponent(nextPath)}${scopeQ}`);
          return;
        }
      } catch {
        /* network — show poll; server will reject vote if unregistered */
      }
      setChecking(false);
    })();
  }, [slugRef, router, hasReceipt, poll.scope, poll.pollKind, poll.id]);

  if (checking) {
    return (
      <div className="card" role="status">
        <p className="text-sm text-muted-stone">…</p>
      </div>
    );
  }

  if (poll.status !== "live") {
    return (
      <div className="card" role="status">
        <h1 className="text-xl font-bold">{pollTitle(poll, lang)}</h1>
        <p className="mt-2">
          {poll.status === "closed" ? t(lang, "poll.closedBody") : t(lang, "poll.notYetOpenBody")}
        </p>
        <Link href={resultsHref(poll)} className="btn-secondary mt-4">
          {t(lang, "poll.viewResults")}
        </Link>
      </div>
    );
  }

  const isNational = isNationalPerformancePoll(poll);

  return (
    <div className="space-y-6 sm:space-y-8">
      <div>
        <div className="mb-3 flex flex-wrap items-start justify-between gap-3">
          <PageContextNav
            backFallback={isNational ? "/women-representatives/poll" : "/polls"}
            extra={
              isNational
                ? [
                    { href: "/women-representatives", labelEn: "Women Reps 2026", labelSw: "Wanawake 2026" },
                    { href: "/women-representatives/results", labelEn: "Rankings", labelSw: "Nafasi" },
                  ]
                : [{ href: "/results", labelEn: "Live results", labelSw: "Matokeo" }]
            }
          />
          {!isNational ? <PollShareButton title={pollTitle(poll, lang)} slug={slugRef} /> : null}
        </div>
        <h1 className="mt-2.5 font-serif text-2xl font-bold tracking-tight text-nairobi-deep dark:text-warm-sand sm:text-3xl">
          {pollTitle(poll, lang)}
        </h1>
        <p className="mt-1.5 text-sm leading-relaxed text-text-secondary">{pollDescription(poll, lang)}</p>
      </div>
      {isNational ? <NationalBallotShareStrip /> : null}
      <PollForm
        poll={poll}
        canonicalSlug={slugRef}
        remainingPolls={remainingPolls}
        hasReceipt={hasReceipt}
      />
    </div>
  );
}
