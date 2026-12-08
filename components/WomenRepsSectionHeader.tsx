"use client";

import { usePathname } from "next/navigation";
import { useLang } from "@/lib/use-lang";
import { t } from "@/lib/i18n";

export function WomenRepsSectionHeader() {
  const pathname = usePathname();
  const [lang] = useLang();

  // Live rankings has its own page title and stats — avoid two stacked headers.
  if (pathname === "/women-representatives/results" || pathname?.startsWith("/women-representatives/results/")) {
    return null;
  }

  return (
    <div>
      <p className="text-xs font-bold uppercase tracking-wider text-civic-orange">{t(lang, "womenReps.sectionLabel")}</p>
      <h1 className="mt-1 font-serif text-2xl font-bold tracking-tight text-nairobi-deep dark:text-warm-sand sm:text-3xl">
        {t(lang, "womenReps.sectionTitle")}
      </h1>
      <p className="mt-1 max-w-2xl text-sm text-text-secondary">{t(lang, "womenReps.sectionSub")}</p>
    </div>
  );
}