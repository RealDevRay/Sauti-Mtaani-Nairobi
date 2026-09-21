"use client";
import dynamic from "next/dynamic";
import type { TrendPoint } from "./SparklineInner";

const Sparkline = dynamic(() => import("./SparklineInner").then((m) => m.SparklineInner), {
  ssr: false,
  // Skeleton placeholder (CSS shapes only) so the card does not jump when the
  // chart mounts — same approach as the public results charts.
  loading: () => (
    <div className="mt-3 space-y-1" aria-hidden="true">
      <div className="h-28 animate-pulse rounded-lg bg-warm-sand" />
      <div className="h-2 w-1/2 rounded bg-warm-sand" />
    </div>
  ),
});

/** Plain-language arrow comparing today against yesterday. */
export function TrendArrow({ today, yesterday }: { today: number; yesterday: number }) {
  const delta = today - yesterday;
  const label =
    delta === 0
      ? "same as yesterday"
      : delta > 0
        ? `up ${delta} on yesterday`
        : `down ${Math.abs(delta)} on yesterday`;
  return (
    <span className="text-xs font-semibold text-muted-stone">
      <span aria-hidden="true">{delta === 0 ? "→" : delta > 0 ? "▲" : "▼"}</span> {label}
    </span>
  );
}

export function StatTrend({ data, label }: { data: TrendPoint[]; label: string }) {
  return (
    <section className="card" aria-label={label}>
      <p className="text-sm text-muted-stone">{label}</p>
      <Sparkline data={data} />
    </section>
  );
}
