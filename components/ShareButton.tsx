"use client";
import { useState } from "react";
import { useLang } from "@/lib/use-lang";

const SHARE_TEXT = "Sauti Mtaani Nairobi — Your voice. Your ward. Your Nairobi.";

/**
 * Share affordance next to the language selector. Uses the Web Share API where
 * available (mobile WhatsApp among the targets); when the sheet is unavailable
 * or dismissed it falls back to a WhatsApp share link AND reveals the
 * copy-to-clipboard control. The copy control is therefore never shown up
 * front — it appears only as the result of pressing Share.
 * Never touches voter state.
 */
export function ShareButton({ variant = "default" }: { variant?: "default" | "inverted" }) {
  const [lang] = useLang();
  const [copied, setCopied] = useState(false);
  const [showCopy, setShowCopy] = useState(false);
  const inverted = variant === "inverted";

  const text = lang === "sw"
    ? "Sauti Mtaani Nairobi — Sauti yako. Kata yako. Nairobi yako."
    : SHARE_TEXT;

  async function share() {
    const url = typeof window !== "undefined" ? window.location.origin : (process.env.NEXT_PUBLIC_SITE_URL || "https://sautimtaani.site");
    if (typeof navigator !== "undefined" && "share" in navigator) {
      try {
        await (navigator as Navigator & { share: (d: { title: string; text: string; url: string }) => Promise<void> }).share({
          title: "Sauti Mtaani Nairobi",
          text,
          url,
        });
        // Shared. Don't push a second fallback at a user who just succeeded.
        return;
      } catch {
        // Includes AbortError (user dismissed the sheet). Reveal the copy
        // fallback rather than hijacking them into a new tab they didn't ask for.
        setShowCopy(true);
        return;
      }
    }
    // No Web Share API at all (most desktop browsers): offer WhatsApp and,
    // alongside it, the copy fallback.
    setShowCopy(true);
    const wa = `https://wa.me/?text=${encodeURIComponent(`${text} ${url}`)}`;
    window.open(wa, "_blank", "noopener,noreferrer");
  }

  async function copy() {
    try {
      const url = window.location.origin;
      await navigator.clipboard.writeText(`${text} ${url}`);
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
        {/* Share-nodes glyph: three linked nodes, the universally recognised
            share affordance. Sized to the 24-unit viewBox so it stays crisp
            next to the sm label (the previous 20-unit path rendered off-centre). */}
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor" className="h-4 w-4 shrink-0">
          <path d="M18 16.08c-.76 0-1.44.3-1.96.77L8.91 12.7c.05-.23.09-.46.09-.7s-.04-.47-.09-.7l7.05-4.11c.54.5 1.25.81 2.04.81 1.66 0 3-1.34 3-3s-1.34-3-3-3-3 1.34-3 3c0 .24.04.47.09.7L8.04 9.81C7.5 9.31 6.79 9 6 9c-1.66 0-3 1.34-3 3s1.34 3 3 3c.79 0 1.5-.31 2.04-.81l7.12 4.16c-.05.21-.08.43-.08.65 0 1.61 1.31 2.92 2.92 2.92s2.92-1.31 2.92-2.92-1.31-2.92-2.92-2.92z" />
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
