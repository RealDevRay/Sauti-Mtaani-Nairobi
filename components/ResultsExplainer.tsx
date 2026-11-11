"use client";
import { useState } from "react";
import { t } from "@/lib/i18n";
import { useLang } from "@/lib/use-lang";

/**
 * Resident-facing "Explain these results" — plain-language AI summary of one
 * poll's already-suppressed aggregates, in the reader's language, with an
 * optional ward-relevant line. Degrades to the server's deterministic fallback
 * text when the AI key is unset — never an error state for residents.
 */
export function ResultsExplainer({ pollId }: { pollId: string }) {
  const [lang] = useLang();
  const [status, setStatus] = useState<"idle" | "loading" | "done" | "error">("idle");
  const [summary, setSummary] = useState("");
  const [wardLine, setWardLine] = useState("");
  const [errorKind, setErrorKind] = useState<"network" | "rate">("network");

  async function run() {
    setStatus("loading");
    setErrorKind("network");
    try {
      let wardSlug: string | undefined;
      try {
        const raw = localStorage.getItem("smn_ward") ?? "";
        if (raw) wardSlug = raw;
      } catch { /* ignore */ }
      const res = await fetch("/api/assist/explain", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ pollId, lang, wardSlug }),
      });
      const data = (await res.json().catch(() => null)) as
        | { ok: true; summary: string; wardLine?: string }
        | { ok: false; message?: string; code?: string }
        | null;
      if (!res.ok && data && "code" in data && data.code === "rate_limited") {
        setStatus("error");
        setErrorKind("rate");
        return;
      }
      if (!data || !data.ok) {
        setStatus("error");
        return;
      }
      setSummary(data.summary);
      setWardLine(data.wardLine ?? "");
      setStatus("done");
    } catch {
      setStatus("error");
    }
  }

  return (
    <section className="card border-l-4 border-l-civic-orange" aria-live="polite">
      <h2 className="font-bold text-nairobi-deep dark:text-warm-sand">
        {lang === "sw" ? "Maelezo kwa ufupi" : "Results in plain words"}
      </h2>
      {status === "idle" && (
        <button type="button" onClick={() => void run()} className="btn-primary mt-3">
          {lang === "sw" ? "Nifafanulie matokeo" : "Explain these results"}
        </button>
      )}
      {status === "loading" && (
        <p className="mt-3 text-sm text-muted-stone">{t(lang, "assist.thinking")}</p>
      )}
      {status === "done" && (
        <div className="mt-3 space-y-2 text-sm leading-relaxed">
          <p>{summary}</p>
          {wardLine && <p className="font-semibold">{wardLine}</p>}
        </div>
      )}
      {status === "error" && (
        <div className="mt-3 space-y-2">
          <p className="text-sm text-muted-stone">
            {errorKind === "rate" ? t(lang, "assist.errRateLimited") : t(lang, "assist.errNetwork")}
          </p>
          <button type="button" onClick={() => void run()} className="btn-secondary">
            {lang === "sw" ? "Jaribu tena" : "Try again"}
          </button>
        </div>
      )}
      <p className="mt-3 text-xs text-muted-stone">{t(lang, "assist.disclaimer")}</p>
    </section>
  );
}
