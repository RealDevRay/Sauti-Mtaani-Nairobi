"use client";
import { useCallback, useEffect, useState } from "react";
import { type Poll } from "@/lib/polls";
import type { PollAggregate } from "@/lib/aggregates";
import { ResultsDetailView } from "@/components/ResultsDetailView";

const REFRESH_MS = 30000;

export interface RemainingPollSummary {
  id: string;
  slug: string;
  title: string;
  titleSw?: string;
}

type ResultsApiPayload = {
  ok: boolean;
  aggregate?: PollAggregate | null;
  offline?: boolean;
};

/**
 * Live results wrapper: fetches the public aggregate immediately on mount,
 * then every 30s (tab visible only). Stale data stays on screen on failure.
 */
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
  const [refreshFailed, setRefreshFailed] = useState(false);
  const [refreshOffline, setRefreshOffline] = useState(false);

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
        const data = (await res.json().catch(() => null)) as ResultsApiPayload | null;
        if (data?.ok && "aggregate" in data) {
          if (data.aggregate) {
            setAgg(data.aggregate);
            setUpdatedAt(Date.now());
            setRefreshFailed(false);
            setRefreshOffline(false);
          } else if (data.offline) {
            setRefreshOffline(true);
            setRefreshFailed(true);
          } else {
            setAgg(null);
            setUpdatedAt(Date.now());
            setRefreshFailed(false);
            setRefreshOffline(false);
          }
        } else {
          setRefreshFailed(true);
        }
      } catch {
        setRefreshFailed(true);
      }
    },
    [poll.id]
  );

  useEffect(() => {
    if (initialAgg && updatedAt === null) setUpdatedAt(Date.now());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [poll.id]);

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
      refreshFailed={refreshFailed}
      refreshOffline={refreshOffline}
      onRetry={() => void refresh({ manual: true })}
      remainingPolls={remainingPolls}
    />
  );
}