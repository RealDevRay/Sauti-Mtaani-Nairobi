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
    <header className="bg-gradient-to-br from-nairobi-deep to-[#071A33] text-white shadow-md">
      <div className="mx-auto max-w-4xl px-4 py-5 sm:px-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <Link href="/" className="flex items-start gap-3">
            <BrandMark className="-mt-1 shrink-0" />
            <span className="block">
              <span className="block text-2xl font-extrabold tracking-wide">SAUTI MTAANI</span>
              <span className="block text-lg font-bold tracking-[0.2em] text-brand-orange">NAIROBI</span>
              <span className="mt-1 block text-sm italic text-warm-sand">
                {t(lang, "header.tagline")}
              </span>
            </span>
          </Link>
          <div className="flex flex-wrap items-center gap-2">
            <LanguageToggle variant="inverted" />
            <ShareButton variant="inverted" />
          </div>
        </div>
        <p className="mt-3 border-t border-white/20 pt-3 text-sm leading-relaxed text-warm-sand">
          {t(lang, "header.office")}
          <br />
          {t(lang, "header.passaris")}
          <br />
          <span className="inline-flex items-center gap-1">
            <span className="inline-block h-2 w-2 rounded-full bg-office-orange" aria-hidden="true" />
            {t(lang, "header.ngaafPatron")}
          </span>
        </p>
        <div className="mt-3">
          <TabNav
            ariaLabel="Primary"
            variant="inverted"
            items={[
              {
                href: "/",
                icon: (
                  <svg aria-hidden="true" viewBox="0 0 20 20" fill="currentColor" className="h-5 w-5">
                    <path d="M10.707 2.293a1 1 0 00-1.414 0l-7 7a1 1 0 001.414 1.414L4 10.414V17a1 1 0 001 1h2a1 1 0 001-1v-2a1 1 0 011-1h2a1 1 0 011 1v2a1 1 0 001 1h2a1 1 0 001-1v-6.586l.293.293a1 1 0 001.414-1.414l-7-7z" />
                  </svg>
                ),
                ariaLabel: "Home",
                ariaLabelSw: "Nyumbani",
              },
              { href: "/polls", label: "Polls", labelSw: "Kura" },
              { href: "/results", label: "Live results", labelSw: "Matokeo ya Moja kwa Moja" },
              { href: "/methodology", label: "Methodology", labelSw: "Mbinu" },
              { href: "/privacy", label: "Privacy", labelSw: "Faragha" },
            ]}
          />
        </div>
      </div>
    </header>
  );
}
