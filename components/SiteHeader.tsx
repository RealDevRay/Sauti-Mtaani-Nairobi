"use client";
import Link from "next/link";
import { BrandMark } from "./BrandMark";
import { LanguageToggle } from "./LanguageToggle";
import { ShareButton } from "./ShareButton";
import { TabNav } from "./TabNav";
import { t } from "@/lib/i18n";
import { useLang } from "@/lib/use-lang";

export function SiteHeader() {
  const [lang] = useLang();
  return (
    <header className="border-b border-header-navy bg-header-navy text-white">
      <div className="content-width flex flex-col gap-2 py-2.5">
        <div className="flex flex-col gap-2.5 max-sm:gap-2 sm:flex-row sm:items-start sm:justify-between sm:gap-3">
          <Link href="/" className="flex min-w-0 max-w-full items-center gap-2.5">
            <BrandMark className="h-9 w-9 shrink-0" />
            <span className="min-w-0">
              <span className="block text-base font-bold leading-tight tracking-wide text-white sm:text-lg">
                SAUTI MTAANI{" "}
                <span className="text-brand-orange">NAIROBI</span>
              </span>
              <span className="mt-0.5 block text-xs italic leading-snug text-warm-sand/90">
                {t(lang, "header.tagline")}
              </span>
            </span>
          </Link>
          <div className="flex w-full shrink-0 items-center justify-end gap-1.5 sm:w-auto">
            <LanguageToggle variant="inverted" className="max-sm:[&_button]:min-h-[36px] max-sm:[&_button]:px-3 max-sm:[&_button]:text-xs" />
            <ShareButton variant="inverted" />
          </div>
        </div>
        <p className="border-t border-white/15 pt-2 text-[11px] leading-snug text-warm-sand/90 sm:text-xs">
          <span>{t(lang, "header.office")}</span>
          <span className="mx-1.5 hidden text-white/40 sm:inline" aria-hidden="true">
            ·
          </span>
          <span className="block sm:inline">{t(lang, "header.passaris")}</span>
          <span className="mx-1.5 hidden text-white/40 sm:inline" aria-hidden="true">
            ·
          </span>
          <span className="mt-0.5 block sm:mt-0 sm:inline">
            <span className="inline-block h-1.5 w-1.5 translate-y-[-1px] rounded-full bg-office-orange align-middle" aria-hidden="true" />{" "}
            {t(lang, "header.ngaafPatron")}
          </span>
        </p>
      </div>
      <div className="border-t border-white/10 bg-nairobi-deep/80">
        <div className="content-width py-1">
          <TabNav
            ariaLabel="Primary"
            variant="inverted"
            items={[
              {
                href: "/",
                icon: (
                  <svg aria-hidden="true" viewBox="0 0 20 20" fill="currentColor" className="h-4 w-4">
                    <path d="M10.707 2.293a1 1 0 00-1.414 0l-7 7a1 1 0 001.414 1.414L4 10.414V17a1 1 0 001 1h2a1 1 0 001-1v-2a1 1 0 011-1h2a1 1 0 011 1v2a1 1 0 001 1h2a1 1 0 001-1v-6.586l.293.293a1 1 0 001.414-1.414l-7-7z" />
                  </svg>
                ),
                ariaLabel: "Home",
                ariaLabelSw: "Nyumbani",
              },
              { href: "/women-representatives", label: "Women Reps 2026", labelSw: "Wanawake 2026" },
              { href: "/polls", label: "Polls", labelSw: "Kura" },
              { href: "/results", label: "Live results", labelSw: "Matokeo ya Moja kwa Moja" },
              { href: "/about", label: "About", labelSw: "Kuhusu" },
            ]}
          />
        </div>
      </div>
    </header>
  );
}