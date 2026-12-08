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
    <nav aria-label={t(lang, "womenReps.nav.aria")} className="grid grid-cols-1 gap-2 sm:grid-cols-2">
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
            className={
              active
                ? "btn-primary min-h-[52px] justify-center text-center text-base"
                : "btn-secondary min-h-[52px] justify-center text-center text-base font-bold"
            }
          >
            {label}
          </Link>
        );
      })}
    </nav>
  );
}