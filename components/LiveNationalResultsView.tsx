"use client";
import { useCallback, useEffect, useState } from "react";
import type { Poll } from "@/lib/polls";
import type { NationalAggregatePayload } from "@/lib/national-aggregates";
import { NationalLiveRanking } from "@/components/NationalLiveRanking";

const REFRESH_MS = 30000;

export function LiveNationalResultsView({
  poll,
  initialAggregate,
}: {
  poll: Poll;
  initialAggregate: NationalAggregatePayload | null;
}) {
  const [aggregate, setAggregate] = useState<NationalAggregatePayload | null>(initialAggregate);
  const [updatedAt, setUpdatedAt] = useState<number | null>(null);
  const [refreshFailed, setRefreshFailed] = useState(false);

  const refresh = useCallback(async (opts?: { manual?: boolean }) => {
    if (!opts?.manual && typeof document !== "undefined" && document.visibilityState === "hidden") return;
    try {
      const res = await fetch("/api/national/results", { cache: "no-store" });
      const data = (await res.json().catch(() => null)) as {
        ok?: boolean;
        aggregate?: NationalAggregatePayload;
      } | null;
      if (data?.ok && data.aggregate) {
        setAggregate(data.aggregate);
        setUpdatedAt(Date.now());
        setRefreshFailed(false);
      } else if (aggregate) {
        setRefreshFailed(true);
      }
    } catch {
      if (aggregate) setRefreshFailed(true);
    }
  }, [aggregate]);

  useEffect(() => {
    if (initialAggregate && updatedAt === null) setUpdatedAt(Date.now());
    void refresh();
    const id = setInterval(() => void refresh(), REFRESH_MS);
    const onVis = () => {
      if (document.visibilityState === "visible") void refresh();
    };
    document.addEventListener("visibilitychange", onVis);
    return () => {
      clearInterval(id);
      document.removeEventListener("visibilitychange", onVis);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!aggregate) {
    return (
      <div className="card text-sm">
        National results are temporarily unavailable.
        <button type="button" className="btn-secondary mt-3" onClick={() => void refresh({ manual: true })}>
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {refreshFailed ? (
        <p className="text-xs text-text-secondary">
          Auto-refresh failed — showing the latest loaded figures.{" "}
          <button
            type="button"
            className="font-semibold underline"
            onClick={() => void refresh({ manual: true })}
          >
            Retry
          </button>
        </p>
      ) : null}
      <NationalLiveRanking poll={poll} aggregate={aggregate} live updatedAt={updatedAt} />
    </div>
  );
}