"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export interface TabItem {
  href: string;
  label: string;
  /** Optional count badge, e.g. pending review items. */
  badge?: number;
}

/**
 * Tab *appearance* with link *semantics*: renders <nav> + <Link> with
 * aria-current="page" on the active item. Never role="tablist" — these
 * navigate to new documents rather than swapping in-page panels.
 */
export function isActive(href: string, pathname: string): boolean {
  if (href === pathname) return true;
  if (href === "/" || href === "/admin") return false; // index routes: exact only
  return pathname.startsWith(`${href}/`);
}

export function TabNav({
  items,
  ariaLabel,
  variant = "light",
}: {
  items: TabItem[];
  ariaLabel: string;
  variant?: "light" | "inverted";
}): JSX.Element {
  const pathname = usePathname();
  const inverted = variant === "inverted";
  return (
    <nav
      aria-label={ariaLabel}
      className="tab-scroll inline-flex max-w-full items-center gap-1 rounded-xl bg-black/5 p-1 dark:bg-white/10"
    >
      {items.map((item) => {
        const active = isActive(item.href, pathname);
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={[
              "inline-flex min-h-[44px] snap-start items-center whitespace-nowrap rounded-lg px-3 py-2 text-sm font-semibold transition-colors",
              active
                ? inverted
                  ? "border-b-2 border-office-orange bg-white/15 text-white shadow-sm"
                  : "bg-civic-white text-nairobi-deep shadow-sm dark:bg-white/15 dark:text-warm-sand"
                : inverted
                  ? "text-warm-sand/80 hover:bg-white/10 hover:text-white"
                  : "text-muted-stone hover:bg-black/5 hover:text-nairobi-deep dark:text-warm-sand/70 dark:hover:text-warm-sand",
            ].join(" ")}
          >
            {item.label}
            {typeof item.badge === "number" && item.badge > 0 ? (
              <span className="ml-1.5 rounded-full bg-office-orange px-1.5 text-xs font-bold text-white">
                {item.badge}
              </span>
            ) : null}
          </Link>
        );
      })}
    </nav>
  );
}
