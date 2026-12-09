"use client";
import { useCallback, useEffect, useRef, useState } from "react";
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
  const [refreshFailed, setRefreshFailed] = useState(false);
  const pending = useRef<AbortController | null>(null);

  const refresh = useCallback(async (opts?: { manual?: boolean }) => {
    if (!opts?.manual && typeof document !== "undefined" && document.visibilityState === "hidden") return;
    pending.current?.abort();
    const controller = new AbortController();
    pending.current = controller;
    try {
      const res = await fetch("/api/national/results", { cache: "no-store", signal: controller.signal });
      const data = (await res.json()) as {
        ok?: boolean;
        aggregate?: NationalAggregatePayload;
      };
      if (controller.signal.aborted) return;
      if (res.ok && data?.ok && data.aggregate) {
        setAggregate(data.aggregate);
        setRefreshFailed(false);
      } else {
        setRefreshFailed(true);
      }
    } catch {
      if (!controller.signal.aborted) setRefreshFailed(true);
    } finally {
      if (pending.current === controller) pending.current = null;
    }
  }, []);

  useEffect(() => {
    void refresh();
    const id = setInterval(() => void refresh(), REFRESH_MS);
    const onVis = () => {
      if (document.visibilityState === "visible") void refresh();
    };
    document.addEventListener("visibilitychange", onVis);
    return () => {
      clearInterval(id);
      document.removeEventListener("visibilitychange", onVis);
      pending.current?.abort();
    };
  }, [refresh]);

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

  const updatedAt = Date.parse(aggregate.updatedAt);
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
      <NationalLiveRanking
        poll={poll}
        aggregate={aggregate}
        lang={lang}
        live={!refreshFailed}
        updatedAt={Number.isFinite(updatedAt) ? updatedAt : null}
      />
    </div>
  );
}
