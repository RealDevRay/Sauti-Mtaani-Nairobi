"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { consentNotice, consentSections } from "@/lib/consent";
import { t } from "@/lib/i18n";
import { useLang } from "@/lib/use-lang";
import { LanguageToggle } from "@/components/LanguageToggle";
import { Spinner } from "@/components/Spinner";

function ensureVoter(): string {
  let v = localStorage.getItem("smn_voter");
  if (!v) {
    v = crypto.randomUUID();
    localStorage.setItem("smn_voter", v);
  }
  return v;
}

export default function ConsentPage() {
  const router = useRouter();
  const [lang] = useLang();
  const [agreed, setAgreed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    ensureVoter();
  }, []);

  async function submit() {
    setError(null);
    if (!agreed) {
      setError(t(lang, "consent.mustTick"));
      return;
    }
    setBusy(true);
    try {
      const voterUuid = ensureVoter();
      // Store consent locally first; server persists consent with registration.
      localStorage.setItem("smn_consent_v1", new Date().toISOString());
      const res = await fetch("/api/consent", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ voterUuid, consentVersion: "v1", agreed: true }),
      });
      if (!res.ok) {
        // Offline / unconfigured: allow continuing; registration will persist consent server-side.
      }
      router.push("/register");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="card space-y-4">
      <LanguageToggle />
      <h1 className="text-2xl font-extrabold text-nairobi-deep dark:text-warm-sand">
        {t(lang, "consent.heading")}
      </h1>

      {/* Short labelled chunks first (comprehension), canonical full text below (fidelity). */}
      <div className="space-y-3">
        {consentSections(lang).map((s) => (
          <section key={s.heading} className="rounded-lg bg-warm-sand p-4 dark:bg-white/5">
            <h2 className="font-bold text-nairobi-deep dark:text-warm-sand">{s.heading}</h2>
            <p className="mt-1 text-sm leading-relaxed">{s.body}</p>
          </section>
        ))}
      </div>

      <details className="rounded-lg border border-stone-300 p-4">
        <summary className="cursor-pointer text-sm font-semibold">
          Read the full official notice text
        </summary>
        <p className="mt-2 text-sm leading-relaxed">{consentNotice(lang)}</p>
      </details>

      <label className="flex min-h-[48px] cursor-pointer items-start gap-3 rounded-lg border border-stone-300 p-3 text-sm">
        <input
          type="checkbox"
          checked={agreed}
          onChange={(e) => setAgreed(e.target.checked)}
          className="mt-1 h-5 w-5 accent-[#1F6B52]"
        />
        <span>{t(lang, "consent.checkbox")}</span>
      </label>

      {error && (
        <p role="alert" className="text-sm font-semibold text-red-700">
          {error}
        </p>
      )}

      <button onClick={submit} disabled={busy || !agreed} className="btn-primary w-full">
        {busy ? <Spinner label={t(lang, "consent.saving")} /> : t(lang, "consent.agree")}
      </button>
    </div>
  );
}
