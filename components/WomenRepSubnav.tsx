"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useLang } from "@/lib/use-lang";
import { NATIONAL_PERFORMANCE_POLL_ID } from "@/lib/national-constants";
import { pollSlug } from "@/lib/poll-slug";
import { NATIONAL_PERFORMANCE_POLL_TITLE } from "@/lib/national-share";

const NATIONAL_POLL_SLUG = pollSlug(NATIONAL_PERFORMANCE_POLL_ID, NATIONAL_PERFORMANCE_POLL_TITLE);

const LINKS = [
  {
    href: "/women-representatives/poll",
    en: "Rate your Woman Rep",
    sw: "Tathmini Mwakilishi wako",
    voteEntry: true as const,
  },
  {
    href: "/women-representatives/results",
    en: "Live rankings",
    sw: "Viwango hai",
    voteEntry: false as const,
  },
] as const;

export function WomenRepSubnav() {
  const pathname = usePathname();
  const [lang] = useLang();
  const isSw = lang === "sw";

  return (
    <nav
      aria-label={isSw ? "Kura ya Mawakilishi wa Wanawake 2026" : "Women Representatives poll 2026"}
      className="grid grid-cols-1 gap-2 sm:grid-cols-2"
    >
      {LINKS.map((item) => {
        const active =
          pathname === item.href ||
          pathname?.startsWith(`${item.href}/`) ||
          (item.voteEntry && pathname === `/polls/${NATIONAL_POLL_SLUG}`);
        const label = isSw ? item.sw : item.en;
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