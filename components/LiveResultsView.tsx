"use client";
import { useEffect, useRef, useState } from "react";
import { type Poll } from "@/lib/polls";
import type { PollAggregate } from "@/lib/aggregates";
import { ResultsDetailView } from "@/components/ResultsDetailView";

const REFRESH_MS = 30000;

/**
 * Live results wrapper: re-fetches the public aggregate every 30s (tab visible
 * only) so counts move without a manual refresh. Stale data stays on screen on
 * failure — a live page must never blank itself because one poll failed.
 */
export interface RemainingPollSummary {
  id: string;
  slug: string;
  title: string;
  titleSw?: string;
}

export function LiveResultsView({
  poll,
  initialAgg,
  threshold,
  remainingPolls = [],
}: {
  poll: Poll;
  initialAgg: PollAggregate | null;
  threshold: number;
  remainingPolls?: RemainingPollSummary[];
}) {
  const [agg, setAgg] = useState<PollAggregate | null>(initialAgg);
  const [updatedAt, setUpdatedAt] = useState<number | null>(null);
  const [failed, setFailed] = useState(false);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    async function refresh() {
      if (typeof document !== "undefined" && document.visibilityState === "hidden") return;
      try {
        const res = await fetch(`/api/results/${poll.id}`, { cache: "no-store" });
        const data = (await res.json().catch(() => null)) as
          | { ok: boolean; aggregate?: PollAggregate | null }
          | null;
        if (data?.ok && "aggregate" in data) {
          setAgg(data.aggregate ?? null);
          setUpdatedAt(Date.now());
          setFailed(false);
        }
      } catch {
        setFailed(true);
      }
    }
    timer.current = setInterval(() => void refresh(), REFRESH_MS);
    return () => {
      if (timer.current) clearInterval(timer.current);
    };
  }, [poll.id]);

  return (
    <ResultsDetailView
      poll={poll}
      agg={agg}
      threshold={threshold}
      live
      updatedAt={updatedAt}
      refreshFailed={failed}
      remainingPolls={remainingPolls}
    />
  );
}
