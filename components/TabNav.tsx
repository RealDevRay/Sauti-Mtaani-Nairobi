"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { useLang } from "@/lib/use-lang";
import { isNationalBallotPath } from "@/lib/national-registration-flow";

export interface TabItem {
  href: string;
  label?: string;
  labelSw?: string;
  /** Optional icon, e.g. for Home button */
  icon?: React.ReactNode;
  /** Optional accessible label when tab is icon-only */
  ariaLabel?: string;
  ariaLabelSw?: string;
  desktopOnly?: boolean;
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
  if (isNationalBallotPath(pathname)) return href === "/women-representatives";
  return pathname.startsWith(`${href}/`);
}

export function TabNav({
  items,
  ariaLabel,
  primary = false,
  onNavigate,
}: {
  items: TabItem[];
  ariaLabel: string;
  primary?: boolean;
  onNavigate?: () => void;
}): JSX.Element {
  const pathname = usePathname();
  const [lang] = useLang();
  return (
    <nav
      aria-label={ariaLabel}
      className={primary
        ? "grid grid-cols-2 gap-2 md:flex md:flex-wrap md:gap-1"
        : "flex w-fit max-w-full flex-wrap items-center gap-1 rounded-xl bg-black/5 p-1 dark:bg-white/10"}
    >
      {items.map((item) => {
        const active = isActive(item.href, pathname);
        const displayLabel = lang === "sw" ? (item.labelSw ?? item.label) : item.label;
        const accessibleName =
          lang === "sw"
            ? (item.ariaLabelSw ?? item.labelSw ?? item.ariaLabel ?? item.label)
            : (item.ariaLabel ?? item.label);
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            aria-current={active ? (item.href === pathname ? "page" : "location") : undefined}
            aria-label={accessibleName}
            title={item.icon && !displayLabel ? accessibleName : undefined}
            className={[
              "min-h-11 items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-semibold leading-snug transition-colors",
              item.desktopOnly ? "hidden min-w-11 justify-center md:inline-flex" : "inline-flex min-w-0",
              primary ? "border border-white/15 md:border-transparent" : "justify-center",
              active
                ? primary
                  ? "bg-white/15 text-white ring-1 ring-inset ring-office-orange/80"
                  : "bg-civic-white text-nairobi-deep shadow-sm dark:bg-white/15 dark:text-warm-sand"
                : primary
                  ? "text-warm-sand hover:bg-white/10 hover:text-white"
                  : "text-muted-stone hover:bg-black/5 hover:text-nairobi-deep dark:text-warm-sand/70 dark:hover:text-warm-sand",
            ].join(" ")}
          >
            {item.icon ? (
              <span className="inline-flex items-center gap-1.5">
                {item.icon}
                {displayLabel ? <span>{displayLabel}</span> : null}
              </span>
            ) : (
              displayLabel
            )}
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
