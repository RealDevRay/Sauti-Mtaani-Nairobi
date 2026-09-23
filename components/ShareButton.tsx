"use client";
import { useState } from "react";
import { useLang } from "@/lib/use-lang";

const SHARE_TEXT = "Sauti Mtaani Nairobi — Your voice. Your ward. Your Nairobi.";

/**
 * Share affordance next to the language selector. Uses the Web Share API where
 * available (mobile WhatsApp among the targets) and falls back to an explicit
 * WhatsApp share link plus copy-to-clipboard. The copy control only renders
 * after the share sheet was dismissed/cancelled — it is a fallback, not a
 * second permanent button. Never touches voter state.
 */
export function ShareButton({ variant = "default" }: { variant?: "default" | "inverted" }) {
  const [lang] = useLang();
  const [copied, setCopied] = useState(false);
  const [showCopy, setShowCopy] = useState(false);
  const inverted = variant === "inverted";

  async function share() {
    const url = typeof window !== "undefined" ? window.location.origin : "https://sauti-mtaani.example";
    const text = lang === "sw"
      ? "Sauti Mtaani Nairobi — Sauti yako. Kata yako. Nairobi yako."
      : SHARE_TEXT;
    try {
      if (typeof navigator !== "undefined" && "share" in navigator) {
        await (navigator as Navigator & { share: (d: { title: string; text: string; url: string }) => Promise<void> }).share({
          title: "Sauti Mtaani Nairobi",
          text,
          url,
        });
        return;
      }
    } catch { /* user cancelled or share failed — reveal the copy fallback */ }
    // No native share sheet (desktop) or it was dismissed: copy the
    // WhatsApp deep link instead of opening a surprising new tab from
    // a header control.
    setShowCopy(true);
    const wa = `https://wa.me/?text=${encodeURIComponent(`${text} ${url}`)}`;
    window.open(wa, "_blank", "noopener,noreferrer");
  }

  async function copy() {
    try {
      const url = window.location.origin;
      await navigator.clipboard.writeText(`${SHARE_TEXT} ${url}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch { /* clipboard unavailable */ }
  }

  return (
    <span className="inline-flex items-center gap-1">
      <button
        type="button"
        onClick={() => void share()}
        aria-label={lang === "sw" ? "Shiriki programu hii" : "Share this app"}
        title={lang === "sw" ? "Shiriki" : "Share"}
        aria-expanded={showCopy}
        className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-full px-4 text-sm font-semibold transition-colors ${
          inverted ? "bg-white/10 text-warm-sand hover:bg-white/20 hover:text-white" : "bg-stone-200/70 text-charcoal hover:text-nairobi-deep dark:bg-white/10 dark:text-warm-sand"
        }`}
      >
        <svg aria-hidden="true" viewBox="0 0 20 20" fill="currentColor" className="h-4 w-4">
          <path d="M15 8a3 3 0 10-2.977-2.63l-4.94 2.47a3 3 0 100 4.319l4.94 2.47a3 3 0 10.895-1.789l-4.94-2.47a3.027 3.027 0 000-.74l4.94-2.47C13.456 7.68 14.19 8 15 8z" />
        </svg>
        {lang === "sw" ? "Shiriki" : "Share"}
      </button>
      {showCopy && (
        <button
          type="button"
          onClick={() => void copy()}
          aria-label={lang === "sw" ? "Nakili kiungo" : "Copy link"}
          title={lang === "sw" ? "Nakili kiungo" : "Copy link"}
          className={`inline-flex min-h-[40px] items-center rounded-full px-3 text-xs font-semibold ${
            inverted ? "text-warm-sand/70 hover:text-white" : "text-muted-stone hover:text-nairobi-deep"
          }`}
        >
          {copied ? "✓" : (lang === "sw" ? "Nakili" : "Copy")}
        </button>
      )}
    </span>
  );
}
