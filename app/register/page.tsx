"use client";
import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { AGE_BANDS, GENDERS } from "@/lib/nairobi-wards";
import { safeNextPath } from "@/lib/flow";
import { t } from "@/lib/i18n";
import { useLang } from "@/lib/use-lang";
import { LanguageToggle } from "@/components/LanguageToggle";
import { WardCombobox } from "@/components/WardCombobox";
import { CountyCombobox } from "@/components/CountyCombobox";
import { NAIROBI_COUNTY_CODE } from "@/lib/national-constants";
import { Spinner } from "@/components/Spinner";
import { PageContextNav } from "@/components/PageContextNav";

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
  const nationalScope =
    searchParams.get("scope") === "national" ||
    next.includes("/women-representatives") ||
    next.includes("women-representatives-performance");
  const [lang] = useLang();
  const [county, setCounty] = useState("");
  const [ward, setWard] = useState("");
  const [ageBand, setAgeBand] = useState("");
  const [gender, setGender] = useState("");
  const [firstName, setFirstName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (nationalScope && !county) {
      return setError(lang === "sw" ? "Chagua kaunti yako." : "Please select your county.");
    }
    const effectiveCounty = nationalScope ? county : NAIROBI_COUNTY_CODE;
    if (effectiveCounty === NAIROBI_COUNTY_CODE && !ward) return setError(t(lang, "register.errWard"));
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
          ...(nationalScope ? { countyCode: effectiveCounty } : {}),
          ...(effectiveCounty === NAIROBI_COUNTY_CODE ? { wardSlug: ward } : {}),
          ageBand,
          gender,
          firstName: firstName.trim() || undefined,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as { message?: string };
      if (!res.ok) {
        setError(data.message ?? "Could not save registration. Please try again.");
        return;
      }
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
      <PageContextNav
        backFallback={`/consent?next=${encodeURIComponent(next)}`}
        extra={
          nationalScope
            ? [{ href: "/women-representatives/poll", labelEn: "Women Reps poll", labelSw: "Kura ya wanawake" }]
            : undefined
        }
      />
      <LanguageToggle />
      <p className="text-xs font-bold uppercase tracking-wider text-muted-stone" aria-label={lang === "sw" ? "Hatua ya 2 kati ya 2" : "Step 2 of 2"}>
        {lang === "sw" ? "Hatua ya 2 kati ya 2 — Usajili" : "Step 2 of 2 — Register"}
      </p>
      <h1 className="font-serif text-2xl font-bold tracking-tight text-nairobi-deep dark:text-warm-sand sm:text-3xl">
        {t(lang, "register.heading")}
      </h1>
      <p className="text-sm text-muted-stone">{t(lang, "register.sub")}</p>
      <p className="text-xs">
        <a className="font-semibold underline text-stone-600 hover:text-nairobi-deep dark:text-stone-300 dark:hover:text-warm-sand" href={`/consent?next=${encodeURIComponent(next)}`}>
          {lang === "sw" ? "← Soma tena taarifa ya idhini" : "← Re-read the consent notice"}
        </a>
      </p>

      {/* Type-ahead combobox: 100+ wards grouped under 17 constituencies is painful
          to scroll in a native <select> on the phones most residents use. */}
      {nationalScope && (
        <p className="rounded-lg border border-border-subtle bg-surface-muted/50 px-3 py-2 text-xs leading-relaxed text-text-primary dark:border-white/10">
          {lang === "sw"
            ? "Chagua kaunti yako. Utataathmini Mwakilishi wa Wanawake wa kaunti hiyo pekee — si mgombea kutoka kaunti nyingine."
            : "Select your county. You will rate your county’s Woman Representative only — not a candidate from another county."}
        </p>
      )}
      {nationalScope ? (
        <CountyCombobox
          value={county}
          onChange={(code) => {
            setCounty(code);
            if (code !== NAIROBI_COUNTY_CODE) setWard("");
          }}
          invalid={Boolean(error?.includes("county") || error?.includes("kaunti"))}
        />
      ) : null}
      {(!nationalScope || county === NAIROBI_COUNTY_CODE) && (
        <WardCombobox
          value={ward}
          onChange={setWard}
          invalid={error === t(lang, "register.errWard")}
        />
      )}
      {nationalScope && county && county !== NAIROBI_COUNTY_CODE ? (
        <p className="text-xs text-text-secondary">
          {lang === "sw"
            ? "Huduma za taifa za Sauti Mtaani hazihitaji kata ya Nairobi kwa kaunti nyingine."
            : "National participation does not require a Nairobi ward for counties outside Nairobi."}
        </p>
      ) : null}

      <fieldset>
        <legend className="label text-xs uppercase tracking-wider text-muted-stone">{t(lang, "register.ageLegend")} *</legend>
        <div className="grid gap-2 sm:grid-cols-3">
          {AGE_BANDS.map((a) => (
            <label
              key={a}
              className={`flex min-h-[48px] cursor-pointer items-center gap-2.5 rounded-lg border p-3 text-sm transition-all ${
                ageBand === a
                  ? "border-nairobi-deep bg-nairobi-deep/[0.04] ring-1 ring-nairobi-deep/15 dark:border-warm-sand dark:bg-white/10 dark:ring-white/20 font-medium text-nairobi-deep dark:text-warm-sand"
                  : "border-stone-200 bg-white hover:border-stone-300 dark:border-white/10 dark:bg-transparent"
              }`}
            >
              <input
                type="radio"
                name="age"
                value={a}
                checked={ageBand === a}
                onChange={() => setAgeBand(a)}
                className="h-4 w-4 accent-[#0A2342] dark:accent-[#F5F0E8]"
                required
              />
              {a}
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset>
        <legend className="label text-xs uppercase tracking-wider text-muted-stone">{t(lang, "register.genderLegend")} *</legend>
        <div className="grid gap-2 sm:grid-cols-3">
          {GENDERS.map((g) => (
            <label
              key={g}
              className={`flex min-h-[48px] cursor-pointer items-center gap-2.5 rounded-lg border p-3 text-sm transition-all ${
                gender === g
                  ? "border-nairobi-deep bg-nairobi-deep/[0.04] ring-1 ring-nairobi-deep/15 dark:border-warm-sand dark:bg-white/10 dark:ring-white/20 font-medium text-nairobi-deep dark:text-warm-sand"
                  : "border-stone-200 bg-white hover:border-stone-300 dark:border-white/10 dark:bg-transparent"
              }`}
            >
              <input
                type="radio"
                name="gender"
                value={g}
                checked={gender === g}
                onChange={() => setGender(g)}
                className="h-4 w-4 accent-[#0A2342] dark:accent-[#F5F0E8]"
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
