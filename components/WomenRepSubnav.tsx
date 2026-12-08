"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useLang } from "@/lib/use-lang";

const LINKS = [
  { href: "/women-representatives", en: "Overview", sw: "Muhtasari" },
  { href: "/women-representatives/poll", en: "Rate performance", sw: "Tathmini utendaji" },
  { href: "/women-representatives/results", en: "Rankings", sw: "Nafasi" },
  { href: "/women-representatives/evidence", en: "Evidence", sw: "Ushahidi" },
  { href: "/women-representatives/methodology", en: "Methodology", sw: "Mbinu" },
] as const;

export function WomenRepSubnav() {
  const pathname = usePathname();
  const [lang] = useLang();
  const isSw = lang === "sw";

  return (
    <nav
      aria-label={isSw ? "Mawakilishi wa Wanawake 2026" : "Women Representatives 2026"}
      className="overflow-x-auto rounded-lg border border-border-subtle bg-civic-white dark:border-white/10 dark:bg-white/5"
    >
      <ul className="flex min-w-max gap-1 p-1.5">
        {LINKS.map((item) => {
          const active =
            pathname === item.href ||
            (item.href !== "/women-representatives" && pathname?.startsWith(item.href));
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                className={`inline-flex rounded-md px-3 py-2 text-xs font-semibold transition-colors sm:text-sm ${
                  active
                    ? "bg-nairobi-deep text-white dark:bg-warm-sand dark:text-nairobi-deep"
                    : "text-text-secondary hover:bg-surface-muted hover:text-nairobi-deep dark:hover:text-warm-sand"
                }`}
              >
                {isSw ? item.sw : item.en}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}