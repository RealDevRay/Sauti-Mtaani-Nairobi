"use client";
import Link from "next/link";
import { type Poll } from "@/lib/polls";
import { pollDescription, pollTitle } from "@/lib/poll-lang";
import { PollForm } from "@/components/PollForm";
import { t } from "@/lib/i18n";
import { useLang } from "@/lib/use-lang";

export function PollDetailView({ poll }: { poll: Poll }) {
  const [lang] = useLang();

  if (poll.status !== "live") {
    return (
      <div className="card" role="status">
        <h1 className="text-xl font-bold">{pollTitle(poll, lang)}</h1>
        <p className="mt-2">
          {poll.status === "closed" ? t(lang, "poll.closedBody") : t(lang, "poll.notYetOpenBody")}
        </p>
        <Link href={`/results/${poll.id}`} className="btn-secondary mt-4">
          {t(lang, "poll.viewResults")}
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div>
        <Link href="/polls" className="text-sm font-semibold underline">
          {t(lang, "poll.backToAll")}
        </Link>
        <h1 className="mt-2 text-2xl font-extrabold text-nairobi-deep">{pollTitle(poll, lang)}</h1>
        <p className="mt-1 text-sm text-muted-stone">{pollDescription(poll, lang)}</p>
      </div>
      <PollForm poll={poll} />
    </div>
  );
}
