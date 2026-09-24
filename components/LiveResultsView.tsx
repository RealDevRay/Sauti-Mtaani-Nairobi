"use client";
import { useCallback, useEffect, useState } from "react";
import { type Poll } from "@/lib/polls";
import type { PollAggregate } from "@/lib/aggregates";
import { ResultsDetailView } from "@/components/ResultsDetailView";

const REFRESH_MS = 30000;

/**
 * Live results wrapper: fetches the public aggregate immediately on mount,
 * then every 30s (tab visible only) so counts move without a manual refresh.
 * Stale data stays on screen on failure — a live page must never blank itself
 * because one poll failed.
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

  const refresh = useCallback(
    async (opts?: { manual?: boolean }) => {
      if (
        !opts?.manual &&
        typeof document !== "undefined" &&
        document.visibilityState === "hidden"
      )
        return;
      try {
        const res = await fetch(`/api/results/${poll.id}`, { cache: "no-store" });
        const data = (await res.json().catch(() => null)) as
          | { ok: boolean; aggregate?: PollAggregate | null }
          | null;
        if (data?.ok && "aggregate" in data) {
          setAgg(data.aggregate ?? null);
          setUpdatedAt(Date.now());
          setFailed(false);
        } else {
          setFailed(true);
        }
      } catch {
        setFailed(true);
      }
    },
    [poll.id]
  );

  // Keep the "Live · Xs ago" badge honest for the SSR aggregate: stamp it on
  // mount (never during render — server/client clocks differ) instead of
  // leaving it generic until the first 30s tick.
  useEffect(() => {
    if (initialAgg && updatedAt === null) setUpdatedAt(Date.now());
    // Only run once per poll — refresh() is stable via useCallback on poll.id.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [poll.id]);

  // Closed polls still get one immediate fetch (final tally) plus manual
  // retry, but no 30s interval or visibility listeners — the count is final.
  const isLive = poll.status === "live";
  useEffect(() => {
    void refresh();
    if (!isLive) return;
    const id = setInterval(() => void refresh(), REFRESH_MS);
    const onVisible = () => {
      if (document.visibilityState === "visible") void refresh();
    };
    const onOnline = () => void refresh({ manual: true });
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("online", onOnline);
    return () => {
      clearInterval(id);
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("online", onOnline);
    };
  }, [refresh, isLive]);

  return (
    <ResultsDetailView
      poll={poll}
      agg={agg}
      threshold={threshold}
      live
      updatedAt={updatedAt}
      refreshFailed={failed}
      onRetry={() => void refresh({ manual: true })}
      remainingPolls={remainingPolls}
    />
  );
}
