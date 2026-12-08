"use client";

import { useEffect, useState } from "react";
import type { NationalAggregatePayload } from "@/lib/national-aggregates";
import { NationalShareBar } from "@/components/NationalShareBar";

export function NationalBallotShareStrip() {
  const [aggregate, setAggregate] = useState<NationalAggregatePayload | null>(null);

  useEffect(() => {
    void fetch("/api/national/results", { cache: "no-store" })
      .then((r) => r.json())
      .then((d: { ok?: boolean; aggregate?: NationalAggregatePayload }) => {
        if (d?.ok && d.aggregate) setAggregate(d.aggregate);
      })
      .catch(() => {});
  }, []);

  if (!aggregate) return null;

  return (
    <NationalShareBar
      rows={aggregate.rows}
      acceptedCount={aggregate.acceptedCount}
      focus="ballot"
    />
  );
}