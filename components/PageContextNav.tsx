"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useLang } from "@/lib/use-lang";

export type PageNavLink = { href: string; labelEn: string; labelSw?: string };

/**
 * Back (history), Home, Polls, plus optional contextual links — replaces lone "← All polls" lines.
 */
export function PageContextNav({
  backFallback = "/polls",
  extra = [],
}: {
  backFallback?: string;
  extra?: PageNavLink[];
}) {
  const router = useRouter();
  const [lang] = useLang();
  const isSw = lang === "sw";

  function goBack() {
    if (typeof window !== "undefined" && window.history.length > 1) {
      router.back();
      return;
    }
    router.push(backFallback);
  }

  const linkClass =
    "rounded-md px-2 py-1 text-xs font-semibold text-text-secondary underline-offset-2 hover:bg-surface-muted hover:text-nairobi-deep hover:underline dark:hover:text-warm-sand";

  return (
    <nav
      aria-label={isSw ? "Urambazaji wa ukurasa" : "Page navigation"}
      className="flex flex-wrap items-center gap-1.5 border-b border-border-subtle pb-3 dark:border-white/10"
    >
      <button
        type="button"
        onClick={goBack}
        className={`${linkClass} border border-transparent`}
      >
        {isSw ? "← Rudi" : "← Back"}
      </button>
      <span className="text-text-secondary/50" aria-hidden="true">
        ·
      </span>
      <Link href="/" className={linkClass}>
        {isSw ? "Nyumbani" : "Home"}
      </Link>
      <span className="text-text-secondary/50" aria-hidden="true">
        ·
      </span>
      <Link href="/polls" className={linkClass}>
        {isSw ? "Kura" : "Polls"}
      </Link>
      {extra.map((item) => (
        <span key={item.href} className="contents">
          <span className="text-text-secondary/50" aria-hidden="true">
            ·
          </span>
          <Link href={item.href} className={linkClass}>
            {isSw && item.labelSw ? item.labelSw : item.labelEn}
          </Link>
        </span>
      ))}
    </nav>
  );
}