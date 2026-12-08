"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useLang } from "@/lib/use-lang";

const LINKS = [
  { href: "/women-representatives/poll", en: "Vote", sw: "Piga kura" },
  { href: "/women-representatives/results", en: "Rankings", sw: "Nafasi" },
] as const;

export function WomenRepSubnav() {
  const pathname = usePathname();
  const [lang] = useLang();
  const isSw = lang === "sw";

  return (
    <nav
      aria-label={isSw ? "Kura ya Mawakilishi wa Wanawake 2026" : "Women Representatives poll 2026"}
      className="overflow-x-auto rounded-lg border border-border-subtle bg-civic-white dark:border-white/10 dark:bg-white/5"
    >
      <ul className="flex min-w-max gap-1 p-1.5">
        {LINKS.map((item) => {
          const active = pathname === item.href || pathname?.startsWith(`${item.href}/`);
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                className={`inline-flex rounded-md px-4 py-2 text-sm font-semibold transition-colors ${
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