"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import type { NationalAggregatePayload } from "@/lib/national-aggregates";
import {
  nationalBallotShareText,
  nationalBallotUrl,
  nationalRankingsShareText,
  nationalRankingsUrl,
  nationalShareFocus,
} from "@/lib/national-share";
import { useLang } from "@/lib/use-lang";
import { t } from "@/lib/i18n";

const DEFAULT_TEXT_EN = "Sauti Mtaani Nairobi — Your voice. Your ward. Your Nairobi.";
const DEFAULT_TEXT_SW = "Sauti Mtaani Nairobi — Sauti yako. Kata yako. Nairobi yako.";

function whatsAppHref(text: string, url: string) {
  return `https://wa.me/?text=${encodeURIComponent(`${text}\n${url}`)}`;
}

/**
 * Site-wide controls for copying and sharing the current page or poll.
 */
export function ShareButton({ variant = "default", onOpen }: {
  variant?: "default" | "inverted";
  onOpen?: () => void;
}) {
  const [lang] = useLang();
  const pathname = usePathname();
  const menuId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [copyFailed, setCopyFailed] = useState(false);
  const [canShare, setCanShare] = useState(false);
  const [aggregate, setAggregate] = useState<NationalAggregatePayload | null>(null);

  const focus = nationalShareFocus(pathname);
  const inverted = variant === "inverted";
  const shareLabel = lang === "sw" ? "Shiriki" : "Share";

  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => setCanShare(typeof navigator.share === "function"), []);

  useEffect(() => {
    if (!open || focus === "page") return;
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
  }, [open, focus]);

  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && rootRef.current?.contains(document.activeElement)) {
        setOpen(false);
        triggerRef.current?.focus();
      }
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
    focus === "rankings"
      ? nationalRankingsShareText(aggregate?.rows ?? [], aggregate?.acceptedCount ?? 0, lang)
      : focus === "ballot"
        ? nationalBallotShareText(lang)
        : defaultText;

  const copyLink = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(primaryUrl);
      setCopyFailed(false);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopyFailed(true);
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
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") return;
      }
    }
    openWhatsApp();
  }, [openWhatsApp, primaryText, primaryUrl]);

  const menuItem =
    "flex min-h-11 w-full items-center gap-2 rounded-md px-3 py-2 text-left text-sm font-medium text-nairobi-deep hover:bg-black/5 dark:text-warm-sand dark:hover:bg-white/10";

  return (
    <div
      ref={rootRef}
      className="inline-flex items-center md:relative"
      onBlur={(event) => {
        if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) setOpen(false);
      }}
    >
      <button
        ref={triggerRef}
        type="button"
        onClick={() => {
          if (!open) {
            setAggregate(null);
            setCopyFailed(false);
            onOpen?.();
          }
          setOpen(!open);
        }}
        aria-expanded={open}
        aria-controls={menuId}
        aria-label={shareLabel}
        className={`inline-flex min-h-11 min-w-11 items-center justify-center gap-1.5 rounded-lg px-2.5 text-sm font-semibold transition-colors md:px-3 ${
          inverted
            ? "bg-white/10 text-warm-sand hover:bg-white/20 hover:text-white"
            : "bg-stone-200/70 text-charcoal hover:text-nairobi-deep dark:bg-white/10 dark:text-warm-sand"
        }`}
      >
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor" className="h-4 w-4 shrink-0">
          <path d="M18 16.08c-.76 0-1.44.3-1.96.77L8.91 12.7c.05-.23.09-.46.09-.7s-.04-.47-.09-.7l7.05-4.11c.54.5 1.25.81 2.04.81 1.66 0 3-1.34 3-3s-1.34-3-3-3-3 1.34-3 3c0 .24.04.47.09.7L8.04 9.81C7.5 9.31 6.79 9 6 9c-1.66 0-3 1.34-3 3s1.34 3 3 3c.79 0 1.5-.31 2.04-.81l7.12 4.16c-.05.21-.08.43-.08.65 0 1.61 1.31 2.92 2.92 2.92s2.92-1.31 2.92-2.92-1.31-2.92-2.92-2.92z" />
        </svg>
        <span className="hidden md:inline">{shareLabel}</span>
      </button>

        <div
          id={menuId}
          hidden={!open}
          role="group"
          aria-label={shareLabel}
          className="absolute right-0 top-[calc(100%+6px)] z-[100] w-[min(100vw-2rem,18rem)] rounded-lg border border-border-subtle bg-civic-white py-1 shadow-lg dark:border-white/15 dark:bg-nairobi-deep"
        >
          <button type="button" className={menuItem} onClick={() => void copyLink()}>
            {copied ? t(lang, "national.share.copied") : t(lang, "national.share.copyLink")}
          </button>
          {copyFailed ? (
            <input
              readOnly
              aria-label={t(lang, "national.share.copyLink")}
              className="mx-2 my-1 w-[calc(100%-1rem)] rounded border border-border-subtle px-2 py-1 text-xs text-text-primary"
              value={primaryUrl}
              onFocus={(event) => event.currentTarget.select()}
            />
          ) : null}
          <button type="button" className={menuItem} onClick={openWhatsApp}>
            {focus === "ballot"
              ? t(lang, "national.share.whatsappBallot")
              : focus === "rankings"
                ? t(lang, "national.share.whatsappRankings")
                : "WhatsApp"}
          </button>
          {canShare && (
            <button type="button" className={menuItem} onClick={() => void nativeShare()}>
              {t(lang, "share.menu.more")}
            </button>
          )}

          {(focus === "rankings" || focus === "ballot") && (
            <>
              <div className="my-1 border-t border-border-subtle dark:border-white/10" role="separator" />
              {focus === "rankings" ? (
                <button
                  type="button"
                  className={menuItem}
                  onClick={() => {
                    window.open(whatsAppHref(nationalBallotShareText(lang), ballotUrl), "_blank", "noopener");
                    setOpen(false);
                  }}
                >
                  {t(lang, "national.share.ballotInstead")}
                </button>
              ) : (
                <button
                  type="button"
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
    </div>
  );
}
