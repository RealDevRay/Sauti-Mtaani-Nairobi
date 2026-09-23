"use client";
import { useState } from "react";
import { useLang } from "@/lib/use-lang";

const SHARE_TEXT = "Sauti Mtaani Nairobi — Your voice. Your ward. Your Nairobi.";

/**
 * Share affordance next to the language selector. Uses the Web Share API where
 * available (mobile WhatsApp among the targets) and falls back to an explicit
 * WhatsApp share link plus copy-to-clipboard. Never touches voter state.
 */
export function ShareButton({ variant = "default" }: { variant?: "default" | "inverted" }) {
  const [lang] = useLang();
  const [copied, setCopied] = useState(false);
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
    } catch { /* user cancelled or share failed — fall through to WhatsApp */ }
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
        className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-full px-4 text-sm font-semibold transition-colors ${
          inverted ? "bg-white/10 text-warm-sand hover:bg-white/20 hover:text-white" : "bg-stone-200/70 text-charcoal hover:text-nairobi-deep dark:bg-white/10 dark:text-warm-sand"
        }`}
      >
        <svg aria-hidden="true" viewBox="0 0 20 20" fill="currentColor" className="h-4 w-4">
          <path d="M13 4.5a2.5 2.5 0 00-2.423-3.11 2.5 2.5 0 00-2.44 3.04L4.5 6.75a2.5 2.5 0 00-.61 4.924l3.637 1.822a2.5 2.5 0 003.633 1.746l3.32 1.66a2.5 2.5 0 102.02-3.429l-3.32-1.66a2.5 2.5 0 00-3.633-1.746L5.91 8.245a2.5 2.5 0 00.61-1.495c0-.22-.028-.433-.08-.636l3.697-2.319A2.5 2.5 0 0013 4.5z" />
        </svg>
        {lang === "sw" ? "Shiriki" : "Share"}
      </button>
      <button
        type="button"
        onClick={() => void copy()}
        aria-label={lang === "sw" ? "Nakili kiungo" : "Copy link"}
        title={lang === "sw" ? "Nakili kiungo" : "Copy link"}
        className={`hidden min-h-[40px] items-center rounded-full px-3 text-xs font-semibold sm:inline-flex ${
          inverted ? "text-warm-sand/70 hover:text-white" : "text-muted-stone hover:text-nairobi-deep"
        }`}
      >
        {copied ? "✓" : (lang === "sw" ? "Nakili" : "Copy")}
      </button>
    </span>
  );
}
