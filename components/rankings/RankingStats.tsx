"use client";

export interface RankingStatsProps {
  lang: "en" | "sw";
  acceptedCount: number;
  constituencyCount: number;
  wardCount: number;
  lastUpdatedLabel: string | null;
  constituencyLabel?: string;
  wardLabel?: string;
}

export function RankingStats({
  lang,
  acceptedCount,
  constituencyCount,
  wardCount,
  lastUpdatedLabel,
  constituencyLabel,
  wardLabel,
}: RankingStatsProps) {
  const items = [
    {
      value: String(acceptedCount),
      en: "Accepted responses",
      sw: "Majibu yaliyokubaliwa",
    },
    {
      value: String(acceptedCount),
      en: "Valid responses",
      sw: "Majibu halali",
    },
    {
      value: String(constituencyCount),
      en: constituencyLabel ?? "Constituencies",
      sw: constituencyLabel ?? "Maeneo bunge",
    },
    {
      value: String(wardCount),
      en: wardLabel ?? "Wards",
      sw: wardLabel ?? "Wodi",
    },
  ];

  return (
    <div className="space-y-2">
      <div
        className="grid grid-cols-2 gap-2 sm:grid-cols-4"
        aria-label={lang === "sw" ? "Takwimu za ushiriki" : "Participation statistics"}
      >
        {items.map((s) => (
          <div
            key={s.en}
            className="rounded-lg border border-border-subtle bg-civic-white px-3 py-2.5 text-center dark:border-white/10 dark:bg-white/5"
          >
            <p className="tabular-nums font-serif text-xl font-bold text-nairobi-deep dark:text-warm-sand">
              {s.value}
            </p>
            <p className="mt-0.5 text-[11px] font-semibold leading-snug text-text-secondary">
              {lang === "sw" ? s.sw : s.en}
            </p>
          </div>
        ))}
      </div>
      {lastUpdatedLabel ? (
        <p className="text-xs text-text-secondary" role="status">
          {lang === "sw" ? "Imesasishwa: " : "Last updated: "}
          {lastUpdatedLabel}
        </p>
      ) : null}
    </div>
  );
}