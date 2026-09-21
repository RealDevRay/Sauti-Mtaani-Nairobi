"use client";
import dynamic from "next/dynamic";
import type { Poll } from "@/lib/polls";
import type { PollAggregate } from "@/lib/aggregates";

const Charts = dynamic(() => import("./ChartsInner").then((m) => m.ChartsInner), {
  ssr: false,
  loading: () => <p className="card text-sm">Loading charts…</p>,
});

export function ResultsCharts({ poll, aggregate }: { poll: Poll; aggregate: PollAggregate }) {
  return <Charts poll={poll} aggregate={aggregate} />;
}
