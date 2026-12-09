"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { type Poll } from "@/lib/polls";
import { pollDescription, pollTitle } from "@/lib/poll-lang";
import { pollSlug, resultsHref } from "@/lib/poll-slug";
import { isNationalPerformancePoll } from "@/lib/national-constants";
import { PollForm } from "@/components/PollForm";
import { PageContextNav } from "@/components/PageContextNav";
import { WomenRepSubnav } from "@/components/WomenRepSubnav";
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
  const isNational = isNationalPerformancePoll(poll);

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
        const scopeQ = isNational ? "&scope=national" : "";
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
  }, [slugRef, router, hasReceipt, isNational]);

  const sectionNavigation = isNational
    ? <WomenRepSubnav onBallot />
    : <PageContextNav href="/polls" label={t(lang, "poll.backToAll")} mobileOnly />;

  if (checking) {
    return (
      <div className="space-y-4">
        {sectionNavigation}
        <div className="card" role="status"><p className="text-sm text-muted-stone">…</p></div>
      </div>
    );
  }

  if (poll.status !== "live") {
    return (
      <div className="space-y-4">
        {sectionNavigation}
        <div className="card" role="status">
          <h1 className="text-xl font-bold">{pollTitle(poll, lang)}</h1>
          <p className="mt-2">
            {poll.status === "closed" ? t(lang, "poll.closedBody") : t(lang, "poll.notYetOpenBody")}
          </p>
          {!isNational && <Link href={resultsHref(poll, slugRef)} className="btn-secondary mt-4">
            {t(lang, "poll.viewResults")}
          </Link>}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 sm:space-y-8">
      <div>
        {sectionNavigation}
        <h1 className="mt-2.5 font-serif text-2xl font-bold tracking-tight text-nairobi-deep dark:text-warm-sand sm:text-3xl">
          {pollTitle(poll, lang)}
        </h1>
        <p className="mt-1.5 text-sm leading-relaxed text-text-secondary">{pollDescription(poll, lang)}</p>
      </div>
      <PollForm
        poll={poll}
        canonicalSlug={slugRef}
        remainingPolls={remainingPolls}
        hasReceipt={hasReceipt}
      />
    </div>
  );
}
