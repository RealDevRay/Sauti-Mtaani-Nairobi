"use client";
import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { consentNotice, consentSections } from "@/lib/consent";
import { safeNextPath } from "@/lib/flow";
import { registrationScopeSuffix } from "@/lib/national-registration-flow";
import { t } from "@/lib/i18n";
import { useLang } from "@/lib/use-lang";
import { LanguageToggle } from "@/components/LanguageToggle";
import { Spinner } from "@/components/Spinner";

export default function ConsentPage() {
  return (
    <Suspense>
      <ConsentForm />
    </Suspense>
  );
}

function ConsentForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  // Where to continue after registration — the poll the resident started, or
  // the poll list when consent was entered directly. Strictly validated.
  const next = safeNextPath(searchParams.get("next"));
  const [lang] = useLang();
  const [agreed, setAgreed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit() {
    setError(null);
    if (!agreed) {
      setError(t(lang, "consent.mustTick"));
      return;
    }
    setBusy(true);
    try {
      // The server mints the voter identifier into an HttpOnly cookie; the
      // client never generates it. Store consent locally first; the server
      // persists consent with registration.
      localStorage.setItem("smn_consent_v1", new Date().toISOString());
      const res = await fetch("/api/consent", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ consentVersion: "v1", agreed: true }),
      });
      if (!res.ok) {
        // Offline / unconfigured: allow continuing; registration will persist consent server-side.
      }
      router.push(`/register?next=${encodeURIComponent(next)}${registrationScopeSuffix(next, searchParams)}`);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="card space-y-4">
      <LanguageToggle />
      <p className="text-xs font-bold uppercase tracking-wider text-muted-stone" aria-label={lang === "sw" ? "Hatua ya 1 kati ya 2" : "Step 1 of 2"}>
        {lang === "sw" ? "Hatua ya 1 kati ya 2 — Idhini" : "Step 1 of 2 — Consent"}
      </p>
      <h1 className="font-serif text-2xl font-bold tracking-tight text-nairobi-deep dark:text-warm-sand sm:text-3xl">
        {t(lang, "consent.heading")}
      </h1>

      {/* Short labelled chunks first (comprehension), canonical full text below (fidelity). */}
      <div className="space-y-3">
        {consentSections(lang).map((s) => (
          <section key={s.heading} className="rounded-lg border border-stone-200/80 bg-stone-50/60 p-4 dark:border-white/10 dark:bg-white/5">
            <h2 className="font-serif font-bold text-nairobi-deep dark:text-warm-sand">{s.heading}</h2>
            <p className="mt-1 text-sm leading-relaxed text-stone-700 dark:text-stone-300">{s.body}</p>
          </section>
        ))}
      </div>

      <details className="rounded-lg border border-stone-200 p-4 text-stone-700 dark:border-white/10 dark:text-stone-300">
        <summary className="cursor-pointer text-xs font-semibold uppercase tracking-wider text-muted-stone hover:text-nairobi-deep dark:hover:text-warm-sand">
          Read full official statutory notice
        </summary>
        <p className="mt-3 text-xs leading-relaxed text-muted-stone">{consentNotice(lang)}</p>
      </details>

      <label
        className={`flex min-h-[48px] cursor-pointer items-start gap-3 rounded-lg border p-3.5 text-sm transition-all ${
          agreed
            ? "border-nairobi-deep bg-nairobi-deep/[0.04] ring-1 ring-nairobi-deep/15 dark:border-warm-sand dark:bg-white/10 dark:ring-white/20 font-medium text-nairobi-deep dark:text-warm-sand"
            : "border-stone-200 bg-white hover:border-stone-300 dark:border-white/10 dark:bg-transparent"
        }`}
      >
        <input
          type="checkbox"
          checked={agreed}
          onChange={(e) => setAgreed(e.target.checked)}
          className="mt-0.5 h-4 w-4 accent-[#0A2342] dark:accent-[#F5F0E8]"
        />
        <span>{t(lang, "consent.checkbox")}</span>
      </label>

      {error && (
        <p role="alert" className="text-sm font-semibold text-red-700">
          {error}
        </p>
      )}

      {/* Never disabled for an unchecked box: a dead button gives no feedback.
          Tapping without ticking explains what to do instead. */}
      <button onClick={submit} disabled={busy} className="btn-primary w-full">
        {busy ? <Spinner label={t(lang, "consent.saving")} /> : t(lang, "consent.agree")}
      </button>
    </div>
  );
}
