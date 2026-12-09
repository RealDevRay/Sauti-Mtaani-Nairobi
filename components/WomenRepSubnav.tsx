"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useLang } from "@/lib/use-lang";
import { isNationalBallotPath } from "@/lib/national-registration-flow";
import { t } from "@/lib/i18n";

const LINKS = [
  { href: "/women-representatives/poll", labelKey: "womenReps.nav.vote", voteEntry: true as const },
  { href: "/women-representatives/results", labelKey: "womenReps.nav.rankings", voteEntry: false as const },
] as const;

export function WomenRepSubnav({ onBallot = false }: { onBallot?: boolean }) {
  const pathname = usePathname();
  const [lang] = useLang();

  return (
    <nav
      aria-label={t(lang, "womenReps.nav.aria")}
      className="grid w-full grid-cols-2 gap-1 rounded-xl border border-border-subtle bg-surface-muted p-1 dark:border-white/10 dark:bg-white/5 sm:w-fit"
    >
      {LINKS.map((item) => {
        const active =
          pathname === item.href ||
          pathname?.startsWith(`${item.href}/`) ||
          (item.voteEntry && (onBallot || isNationalBallotPath(pathname)));
        const label = t(lang, item.labelKey);
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={[
              "inline-flex min-h-11 min-w-0 items-center justify-center rounded-lg px-2.5 py-2 text-center text-sm font-semibold leading-snug transition-colors sm:min-w-40 sm:px-4",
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
