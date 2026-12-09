"use client";
import { useCallback, useEffect, useState } from "react";
import type { Poll } from "@/lib/polls";
import type { NationalAggregatePayload } from "@/lib/national-aggregates";
import { NationalLiveRanking } from "@/components/NationalLiveRanking";
import { t, type Lang } from "@/lib/i18n";
import { useLang } from "@/lib/use-lang";

const REFRESH_MS = 30000;

export function LiveNationalResultsView({
  poll,
  initialAggregate,
  initialLang,
}: {
  poll: Poll;
  initialAggregate: NationalAggregatePayload | null;
  initialLang: Lang;
}) {
  const [lang] = useLang(initialLang);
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
      <div lang={lang} className="card text-sm">
        {t(lang, "national.rankings.temporarilyUnavailable")}
        <button type="button" className="btn-secondary mt-3" onClick={() => void refresh({ manual: true })}>
          {t(lang, "national.rankings.retry")}
        </button>
      </div>
    );
  }

  return (
    <div lang={lang} className="space-y-3">
      {refreshFailed ? (
        <p className="text-xs text-text-secondary">
          {t(lang, "national.rankings.refreshFailed")}{" "}
          <button
            type="button"
            className="font-semibold underline"
            onClick={() => void refresh({ manual: true })}
          >
            {t(lang, "national.rankings.retry")}
          </button>
        </p>
      ) : null}
      <NationalLiveRanking poll={poll} aggregate={aggregate} lang={lang} live updatedAt={updatedAt} />
    </div>
  );
}
