"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BrandMark } from "./BrandMark";
import { LanguageToggle } from "./LanguageToggle";
import { ShareButton } from "./ShareButton";
import { TabNav, type TabItem } from "./TabNav";
import { t } from "@/lib/i18n";
import { useLang } from "@/lib/use-lang";

const PRIMARY_LINKS: TabItem[] = [
  {
    href: "/",
    desktopOnly: true,
    ariaLabel: "Home",
    ariaLabelSw: "Nyumbani",
    icon: (
      <svg aria-hidden="true" viewBox="0 0 20 20" fill="currentColor" className="h-4 w-4">
        <path d="M10.707 2.293a1 1 0 00-1.414 0l-7 7a1 1 0 001.414 1.414L4 10.414V17a1 1 0 001 1h2a1 1 0 001-1v-2a1 1 0 011-1h2a1 1 0 011 1v2a1 1 0 001 1h2a1 1 0 001-1v-6.586l.293.293a1 1 0 001.414-1.414l-7-7z" />
      </svg>
    ),
  },
  { href: "/women-representatives", label: "Women Reps 2026", labelSw: "Wawakilishi wa Wanawake 2026" },
  { href: "/polls", label: "Polls", labelSw: "Kura" },
  { href: "/results", label: "Live results", labelSw: "Matokeo ya moja kwa moja" },
  { href: "/about", label: "About", labelSw: "Kuhusu" },
];

export function SiteHeader() {
  const [lang] = useLang();
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuButton = useRef<HTMLButtonElement>(null);

  useEffect(() => setMenuOpen(false), [pathname]);

  return (
    <header
      className="border-b border-header-navy bg-header-navy text-white"
      onKeyDown={(event) => {
        if (event.key !== "Escape" || !menuOpen || !menuButton.current?.getClientRects().length) return;
        setMenuOpen(false);
        menuButton.current.focus();
      }}
    >
      <div className="content-width grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-2 gap-y-2.5 py-2.5 md:grid-cols-[minmax(0,1fr)_auto_auto] md:gap-x-3">
        <Link
          href="/"
          aria-label={t(lang, "nav.brandHome")}
          aria-current={pathname === "/" ? "page" : undefined}
          className="col-start-1 row-start-1 flex min-h-11 min-w-0 items-center gap-2.5 rounded-sm"
        >
          <BrandMark className="h-8 w-8 shrink-0 sm:h-9 sm:w-9" />
          <span className="min-w-0">
            <span className="block text-xs font-bold leading-tight tracking-wide text-white min-[360px]:text-sm sm:text-lg">
              <span className="whitespace-nowrap">SAUTI MTAANI</span> <span className="text-brand-orange">NAIROBI</span>
            </span>
            <span className="mt-0.5 hidden text-xs italic leading-snug text-warm-sand/90 sm:block">
              {t(lang, "header.tagline")}
            </span>
          </span>
        </Link>

        <div className="col-span-full row-start-2 md:col-span-1 md:col-start-2 md:row-start-1">
          <LanguageToggle variant="inverted" className="max-md:[&_button]:px-3 max-md:[&_button]:text-xs" />
        </div>

        <div className="relative col-start-2 row-start-1 flex items-center gap-1.5 md:col-start-3">
          <ShareButton variant="inverted" onOpen={() => setMenuOpen(false)} />
          <button
            ref={menuButton}
            type="button"
            aria-expanded={menuOpen}
            aria-controls="primary-site-navigation"
            onClick={() => setMenuOpen((open) => !open)}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-white/20 px-2.5 text-sm font-semibold hover:bg-white/10 md:hidden"
          >
            <svg aria-hidden="true" viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round">
              <path d={menuOpen ? "M6 6l12 12M18 6L6 18" : "M3 6h18M3 12h18M3 18h18"} />
            </svg>
            {t(lang, "nav.menu")}
          </button>
        </div>

        <p className="col-span-full row-start-3 flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5 border-t border-white/15 pt-2 text-[11px] leading-snug text-warm-sand/90 md:row-start-2 md:text-xs">
          <span>{t(lang, "header.office")}</span>
          <span aria-hidden="true" className="hidden text-white/40 md:inline">·</span>
          <span>{t(lang, "header.passaris")}</span>
          <span aria-hidden="true" className="hidden text-white/40 md:inline">·</span>
          <span className="text-warm-sand/80">{t(lang, "header.ngaafPatron")}</span>
        </p>
      </div>

      <div id="primary-site-navigation" className={`${menuOpen ? "block" : "hidden"} border-t border-white/10 bg-nairobi-deep/80 md:block`}>
        <div className="content-width py-2 md:py-1">
          <TabNav items={PRIMARY_LINKS} ariaLabel={t(lang, "nav.primary")} primary onNavigate={() => setMenuOpen(false)} />
        </div>
      </div>
    </header>
  );
}
