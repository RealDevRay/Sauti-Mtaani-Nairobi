"use client";
import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { AGE_BANDS, GENDERS } from "@/lib/nairobi-wards";
import { safeNextPath } from "@/lib/flow";
import { t } from "@/lib/i18n";
import { useLang } from "@/lib/use-lang";
import { LanguageToggle } from "@/components/LanguageToggle";
import { WardCombobox } from "@/components/WardCombobox";
import { Spinner } from "@/components/Spinner";

export default function RegisterPage() {
  return (
    <Suspense>
      <RegisterForm />
    </Suspense>
  );
}

function RegisterForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  // Return leg of the voting flow: back to the poll the resident started.
  const next = safeNextPath(searchParams.get("next"));
  const [lang] = useLang();
  const [ward, setWard] = useState("");
  const [ageBand, setAgeBand] = useState("");
  const [gender, setGender] = useState("");
  const [firstName, setFirstName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!ward) return setError(t(lang, "register.errWard"));
    if (!ageBand) return setError(t(lang, "register.errAge"));
    if (!gender) return setError(t(lang, "register.errGender"));
    setBusy(true);
    try {
      // Server owns the identifier (HttpOnly cookie minted at /consent); the
      // body carries demographics only. The response echoes the identifier so
      // the voting form can keep its localStorage mirror.
      const res = await fetch("/api/register", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          wardSlug: ward,
          ageBand,
          gender,
          firstName: firstName.trim() || undefined,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as { message?: string; voterUuid?: string };
      if (!res.ok) {
        setError(data.message ?? "Could not save registration. Please try again.");
        return;
      }
      if (data.voterUuid) localStorage.setItem("smn_voter", data.voterUuid);
      // The reader's own ward powers the optional ward line in the AI results
      // explainer. Stored locally only — never sent except back as the reader's
      // own context for that explanation.
      try {
        localStorage.setItem("smn_ward", ward);
      } catch { /* ignore */ }
      router.push(next);
    } catch {
      setError(t(lang, "register.errNetwork"));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="card space-y-5">
      <LanguageToggle />
      <p className="text-xs font-bold uppercase tracking-wider text-muted-stone" aria-label={lang === "sw" ? "Hatua ya 2 kati ya 2" : "Step 2 of 2"}>
        {lang === "sw" ? "Hatua ya 2 kati ya 2 — Usajili" : "Step 2 of 2 — Register"}
      </p>
      <h1 className="text-2xl font-extrabold text-nairobi-deep dark:text-warm-sand">
        {t(lang, "register.heading")}
      </h1>
      <p className="text-sm text-muted-stone">{t(lang, "register.sub")}</p>
      <p className="text-sm">
        <a className="font-semibold underline" href={`/consent?next=${encodeURIComponent(next)}`}>
          {lang === "sw" ? "← Soma tena taarifa ya idhini" : "← Re-read the consent notice"}
        </a>
      </p>

      {/* Type-ahead combobox: 100+ wards grouped under 17 constituencies is painful
          to scroll in a native <select> on the phones most residents use. */}
      <WardCombobox value={ward} onChange={setWard} invalid={error === t(lang, "register.errWard")} />

      <fieldset>
        <legend className="label">{t(lang, "register.ageLegend")} *</legend>
        <div className="grid gap-2 sm:grid-cols-3">
          {AGE_BANDS.map((a) => (
            <label
              key={a}
              className={`flex min-h-[48px] cursor-pointer items-center gap-2 rounded-lg border p-3 text-sm ${
                ageBand === a ? "border-civic-orange bg-civic-orange/5" : "border-stone-300"
              }`}
            >
              <input
                type="radio"
                name="age"
                value={a}
                checked={ageBand === a}
                onChange={() => setAgeBand(a)}
                className="h-5 w-5 accent-[#EA580C]"
                required
              />
              {a}
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset>
        <legend className="label">{t(lang, "register.genderLegend")} *</legend>
        <div className="grid gap-2 sm:grid-cols-3">
          {GENDERS.map((g) => (
            <label
              key={g}
              className={`flex min-h-[48px] cursor-pointer items-center gap-2 rounded-lg border p-3 text-sm ${
                gender === g ? "border-civic-orange bg-civic-orange/5" : "border-stone-300"
              }`}
            >
              <input
                type="radio"
                name="gender"
                value={g}
                checked={gender === g}
                onChange={() => setGender(g)}
                className="h-5 w-5 accent-[#EA580C]"
                required
              />
              {g}
            </label>
          ))}
        </div>
      </fieldset>

      <div>
        <label htmlFor="fname" className="label">
          {t(lang, "register.firstName")}
        </label>
        <input
          id="fname"
          className="input"
          value={firstName}
          onChange={(e) => setFirstName(e.target.value)}
          maxLength={60}
          autoComplete="given-name"
        />
        <p className="mt-1 text-xs text-muted-stone">{t(lang, "register.firstNameNote")}</p>
      </div>

      {error && (
        <p role="alert" className="text-sm font-semibold text-red-700">
          {error}
        </p>
      )}

      <button type="submit" disabled={busy} className="btn-primary w-full">
        {busy ? <Spinner label={t(lang, "register.saving")} /> : t(lang, "register.submit")}
      </button>
    </form>
  );
}
