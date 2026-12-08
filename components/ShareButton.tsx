"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import type { NationalAggregatePayload } from "@/lib/national-aggregates";
import { shareOrDownloadNationalPoster } from "@/lib/download-national-poster";
import {
  nationalBallotShareText,
  nationalBallotUrl,
  nationalPollSlug,
  nationalRankingsShareText,
  nationalRankingsUrl,
} from "@/lib/national-share";
import { useLang } from "@/lib/use-lang";
import { t } from "@/lib/i18n";

const DEFAULT_TEXT_EN = "Sauti Mtaani Nairobi — Your voice. Your ward. Your Nairobi.";
const DEFAULT_TEXT_SW = "Sauti Mtaani Nairobi — Sauti yako. Kata yako. Nairobi yako.";

type ShareFocus = "page" | "rankings" | "ballot";

function whatsAppHref(text: string, url: string) {
  return `https://wa.me/?text=${encodeURIComponent(`${text}\n${url}`)}`;
}

function shareContext(pathname: string | null): ShareFocus {
  if (!pathname) return "page";
  if (pathname.includes("/women-representatives/results")) return "rankings";
  if (pathname === `/polls/${nationalPollSlug()}` || pathname === "/women-representatives/poll") return "ballot";
  if (pathname.startsWith("/women-representatives")) return "rankings";
  return "page";
}

/**
 * Single share entry point (header). Opens a compact menu: copy link, WhatsApp,
 * system share, and — on national rankings — poster download. Replaces bulky
 * in-page share banners.
 */
export function ShareButton({ variant = "default" }: { variant?: "default" | "inverted" }) {
  const [lang] = useLang();
  const pathname = usePathname();
  const menuId = useId();
  const rootRef = useRef<HTMLSpanElement>(null);
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [posterBusy, setPosterBusy] = useState<number | null>(null);
  const [posterError, setPosterError] = useState<string | null>(null);
  const [aggregate, setAggregate] = useState<NationalAggregatePayload | null>(null);

  const focus = shareContext(pathname);
  const inverted = variant === "inverted";

  useEffect(() => {
    if (focus === "page") return;
    let cancelled = false;
    void fetch("/api/national/results", { cache: "no-store" })
      .then((r) => r.json())
      .then((d: { ok?: boolean; aggregate?: NationalAggregatePayload }) => {
        if (!cancelled && d?.ok && d.aggregate) setAggregate(d.aggregate);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [focus]);

  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onDoc);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDoc);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const pageUrl = typeof window !== "undefined" ? window.location.href : nationalRankingsUrl();

  const rankingsUrl =
    typeof window !== "undefined" ? nationalRankingsUrl(window.location.origin) : nationalRankingsUrl();
  const ballotUrl =
    typeof window !== "undefined" ? nationalBallotUrl(window.location.origin) : nationalBallotUrl();

  const defaultText = lang === "sw" ? DEFAULT_TEXT_SW : DEFAULT_TEXT_EN;

  const primaryUrl =
    focus === "ballot" ? ballotUrl : focus === "rankings" ? rankingsUrl : pageUrl;

  const primaryText =
    focus === "rankings" && aggregate
      ? nationalRankingsShareText(aggregate.rows, aggregate.acceptedCount, lang)
      : focus === "ballot"
        ? nationalBallotShareText(lang)
        : defaultText;

  const copyLink = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(primaryUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* clipboard unavailable */
    }
  }, [primaryUrl]);

  const openWhatsApp = useCallback(() => {
    window.open(whatsAppHref(primaryText, primaryUrl), "_blank", "noopener,noreferrer");
    setOpen(false);
  }, [primaryText, primaryUrl]);

  const nativeShare = useCallback(async () => {
    if (typeof navigator !== "undefined" && "share" in navigator) {
      try {
        await navigator.share({
          title: "Sauti Mtaani",
          text: primaryText,
          url: primaryUrl,
        });
        setOpen(false);
        return;
      } catch {
        /* dismissed */
      }
    }
    openWhatsApp();
  }, [openWhatsApp, primaryText, primaryUrl]);

  const onPoster = useCallback(async (top: number) => {
    setPosterError(null);
    setPosterBusy(top);
    const result = await shareOrDownloadNationalPoster(top, primaryText);
    setPosterBusy(null);
    if (result.ok) {
      setOpen(false);
    } else {
      setPosterError(result.message);
    }
  }, [primaryText]);

  const menuItem =
    "flex w-full items-center gap-2 rounded-md px-3 py-2.5 text-left text-sm font-medium text-nairobi-deep hover:bg-black/5 dark:text-warm-sand dark:hover:bg-white/10";

  return (
    <span ref={rootRef} className="relative inline-flex items-center">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={menuId}
        aria-label={lang === "sw" ? "Shiriki" : "Share"}
        title={lang === "sw" ? "Shiriki" : "Share"}
        className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-full px-4 text-sm font-semibold transition-colors ${
          inverted
            ? "bg-white/10 text-warm-sand hover:bg-white/20 hover:text-white"
            : "bg-stone-200/70 text-charcoal hover:text-nairobi-deep dark:bg-white/10 dark:text-warm-sand"
        }`}
      >
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor" className="h-4 w-4 shrink-0">
          <path d="M18 16.08c-.76 0-1.44.3-1.96.77L8.91 12.7c.05-.23.09-.46.09-.7s-.04-.47-.09-.7l7.05-4.11c.54.5 1.25.81 2.04.81 1.66 0 3-1.34 3-3s-1.34-3-3-3-3 1.34-3 3c0 .24.04.47.09.7L8.04 9.81C7.5 9.31 6.79 9 6 9c-1.66 0-3 1.34-3 3s1.34 3 3 3c.79 0 1.5-.31 2.04-.81l7.12 4.16c-.05.21-.08.43-.08.65 0 1.61 1.31 2.92 2.92 2.92s2.92-1.31 2.92-2.92-1.31-2.92-2.92-2.92z" />
        </svg>
        {lang === "sw" ? "Shiriki" : "Share"}
      </button>

      {open ? (
        <div
          id={menuId}
          role="menu"
          className="absolute right-0 top-[calc(100%+6px)] z-[100] w-[min(100vw-2rem,18rem)] rounded-lg border border-border-subtle bg-civic-white py-1 shadow-lg dark:border-white/15 dark:bg-nairobi-deep"
        >
          <button type="button" role="menuitem" className={menuItem} onClick={() => void copyLink()}>
            {copied ? t(lang, "national.share.copied") : t(lang, "national.share.copyLink")}
          </button>
          <button type="button" role="menuitem" className={menuItem} onClick={openWhatsApp}>
            {focus === "ballot"
              ? t(lang, "national.share.whatsappBallot")
              : focus === "rankings"
                ? t(lang, "national.share.whatsappRankings")
                : lang === "sw"
                  ? "WhatsApp"
                  : "WhatsApp"}
          </button>
          <button type="button" role="menuitem" className={menuItem} onClick={() => void nativeShare()}>
            {t(lang, "share.menu.more")}
          </button>

          {(focus === "rankings" || focus === "ballot") && (
            <>
              <div className="my-1 border-t border-border-subtle dark:border-white/10" role="separator" />
              {focus === "rankings" ? (
                <>
                  <p className="px-3 py-1 text-[11px] font-semibold uppercase tracking-wide text-text-secondary">
                    {t(lang, "national.poster.title")}
                  </p>
                  {[10, 20].map((n) => (
                    <button
                      key={n}
                      type="button"
                      role="menuitem"
                      disabled={posterBusy !== null}
                      className={`${menuItem} disabled:opacity-60`}
                      onClick={() => void onPoster(n)}
                    >
                      {posterBusy === n ? "…" : t(lang, "national.poster.topN", { n })}
                    </button>
                  ))}
                  {posterError ? (
                    <p className="px-3 pb-1 text-xs text-red-700 dark:text-red-300" role="alert">
                      {posterError}
                    </p>
                  ) : null}
                  <button
                    type="button"
                    role="menuitem"
                    className={`${menuItem} text-text-secondary`}
                    onClick={() => {
                      window.open(whatsAppHref(nationalBallotShareText(lang), ballotUrl), "_blank", "noopener");
                      setOpen(false);
                    }}
                  >
                    {t(lang, "national.share.ballotInstead")}
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  role="menuitem"
                  className={menuItem}
                  onClick={() => {
                    const text =
                      aggregate != null
                        ? nationalRankingsShareText(aggregate.rows, aggregate.acceptedCount, lang)
                        : nationalRankingsShareText([], 0, lang);
                    window.open(whatsAppHref(text, rankingsUrl), "_blank", "noopener");
                    setOpen(false);
                  }}
                >
                  {t(lang, "national.share.rankingsInstead")}
                </button>
              )}
            </>
          )}
        </div>
      ) : null}
    </span>
  );
}