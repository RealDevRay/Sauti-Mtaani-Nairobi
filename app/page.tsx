"use client";
import Link from "next/link";
import { noEffectNotice } from "@/lib/consent";
import { t } from "@/lib/i18n";
import { useLang } from "@/lib/use-lang";
import { ResidentAssist } from "@/components/ResidentAssist";
import { OfficeHelp } from "@/components/OfficeHelp";
import { PollTicker } from "@/components/PollTicker";

const STEP_KEYS = ["home.step1", "home.step2", "home.step3", "home.step4"] as const;

export default function Home() {
  const [lang] = useLang();
  return (
    <div className="space-y-6">
      <PollTicker />
      <section className="card">
        <h1 className="text-2xl font-extrabold text-nairobi-deep dark:text-warm-sand sm:text-3xl">
          Your voice. Your ward. Your Nairobi.
        </h1>
        <p className="mt-3 leading-relaxed">{t(lang, "home.heroBody")}</p>
        <p className="mt-3 rounded-lg bg-warm-sand p-3 text-sm font-semibold dark:bg-white/10">
          {noEffectNotice(lang)}
        </p>
        <div className="mt-5 flex flex-col gap-3 sm:flex-row">
          <Link href="/polls/nairobi-woman-representative-2027-survey" className="btn-primary">
            <svg aria-hidden="true" viewBox="0 0 20 20" fill="currentColor" className="mr-2 h-5 w-5">
              <path
                fillRule="evenodd"
                d="M16.704 4.153a.75.75 0 01.143 1.052l-8 10.5a.75.75 0 01-1.127.075l-4.5-4.5a.75.75 0 011.06-1.06l3.894 3.893 7.48-9.817a.75.75 0 011.05-.143z"
                clipRule="evenodd"
              />
            </svg>
            {t(lang, "home.takePart")}
          </Link>
          <Link href="/results" className="btn-secondary">
            <svg aria-hidden="true" viewBox="0 0 20 20" fill="currentColor" className="mr-2 h-5 w-5">
              <path d="M15.5 2A1.5 1.5 0 0014 3.5v13a1.5 1.5 0 001.5 1.5h1a1.5 1.5 0 001.5-1.5v-13A1.5 1.5 0 0016.5 2h-1zM9.5 6A1.5 1.5 0 008 7.5v9A1.5 1.5 0 009.5 18h1a1.5 1.5 0 001.5-1.5v-9A1.5 1.5 0 0010.5 6h-1zM3.5 10A1.5 1.5 0 002 11.5v5A1.5 1.5 0 003.5 18h1A1.5 1.5 0 006 16.5v-5A1.5 1.5 0 004.5 10h-1z" />
            </svg>
            {t(lang, "home.seeResults")}
          </Link>
        </div>
      </section>

      <ResidentAssist />

      <OfficeHelp />

      <section className="grid gap-4 sm:grid-cols-2">
        <div className="card">
          <h2 className="font-bold text-nairobi-deep dark:text-warm-sand">{t(lang, "home.howItWorks")}</h2>
          <ol className="mt-3 space-y-3 text-sm leading-relaxed">
            {STEP_KEYS.map((key, i) => (
              <li key={key} className="flex items-start gap-3">
                <span className="mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-nairobi-deep text-xs font-bold text-white dark:bg-civic-orange">
                  {i + 1}
                </span>
                <span>{t(lang, key)}</span>
              </li>
            ))}
          </ol>
        </div>
        <div className="card border-l-4 border-l-ngaaf-pink">
          <h2 className="font-bold text-nairobi-deep dark:text-warm-sand">NGAAF Nairobi County</h2>
          <p className="mt-2 text-sm leading-relaxed">{t(lang, "home.ngaafBody")}</p>
          <Link href="/polls" className="mt-3 inline-flex items-center gap-1 font-semibold text-ngaaf-pink underline">
            {t(lang, "home.ngaafLink")}
            <svg aria-hidden="true" viewBox="0 0 20 20" fill="currentColor" className="h-4 w-4">
              <path
                fillRule="evenodd"
                d="M3 10a.75.75 0 01.75-.75h10.638L11.29 6.15a.75.75 0 111.02-1.1l4.5 4.25a.75.75 0 010 1.1l-4.5 4.25a.75.75 0 11-1.02-1.1l3.098-2.85H3.75A.75.75 0 013 10z"
                clipRule="evenodd"
              />
            </svg>
          </Link>
        </div>
      </section>

      <section className="card">
        <h2 className="font-bold text-nairobi-deep dark:text-warm-sand">{t(lang, "home.privacyHeading")}</h2>
        <p className="mt-2 text-sm leading-relaxed">{t(lang, "home.privacyBody")}</p>
        <div className="mt-3 flex flex-wrap gap-4 text-sm font-semibold">
          <Link className="underline" href="/privacy">{t(lang, "home.privacyNotice")}</Link>
          <Link className="underline" href="/methodology">{t(lang, "home.methodology")}</Link>
          <Link className="underline" href="/delete-data">{t(lang, "home.deleteData")}</Link>
        </div>
      </section>
    </div>
  );
}
