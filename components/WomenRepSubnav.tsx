"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useLang } from "@/lib/use-lang";
import { nationalBallotPath } from "@/lib/national-registration-flow";
import { t } from "@/lib/i18n";

const NATIONAL_BALLOT_PATH = nationalBallotPath();

const LINKS = [
  { href: "/women-representatives/poll", labelKey: "womenReps.nav.vote", voteEntry: true as const },
  { href: "/women-representatives/results", labelKey: "womenReps.nav.rankings", voteEntry: false as const },
] as const;

export function WomenRepSubnav() {
  const pathname = usePathname();
  const [lang] = useLang();

  return (
    <nav
      aria-label={t(lang, "womenReps.nav.aria")}
      className="tab-scroll inline-flex max-w-full items-center gap-1 rounded-xl border border-border-subtle bg-surface-muted/50 p-1 dark:border-white/10 dark:bg-white/5"
    >
      {LINKS.map((item) => {
        const active =
          pathname === item.href ||
          pathname?.startsWith(`${item.href}/`) ||
          (item.voteEntry && pathname === NATIONAL_BALLOT_PATH);
        const label = t(lang, item.labelKey);
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={[
              "inline-flex min-h-[44px] flex-1 items-center justify-center whitespace-nowrap rounded-lg px-4 py-2 text-sm font-semibold transition-colors sm:flex-initial sm:min-w-[10rem]",
              active
                ? "bg-civic-white text-nairobi-deep shadow-sm dark:bg-white/15 dark:text-warm-sand"
                : "text-muted-stone hover:bg-black/5 hover:text-nairobi-deep dark:text-warm-sand/80 dark:hover:bg-white/10 dark:hover:text-warm-sand",
            ].join(" ")}
          >
            {label}
          </Link>
        );
      })}
    </nav>
  );
}