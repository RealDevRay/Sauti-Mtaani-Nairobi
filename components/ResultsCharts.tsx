"use client";
import dynamic from "next/dynamic";
import type { Poll } from "@/lib/polls";
import type { PollAggregate } from "@/lib/aggregates";
import { ChartSkeleton } from "./ChartSkeleton";

const Charts = dynamic(() => import("./ChartsInner").then((m) => m.ChartsInner), {
  ssr: false,
  // Skeleton (pure CSS shapes) rather than a bare text line, so the results
  // layout does not visibly jump when the chart bundle arrives.
  loading: () => <ChartSkeleton label="Loading charts…" />,
});

export function ResultsCharts({ poll, aggregate }: { poll: Poll; aggregate: PollAggregate }) {
  return <Charts poll={poll} aggregate={aggregate} />;
}
