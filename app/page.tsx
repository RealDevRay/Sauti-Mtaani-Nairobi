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
    <div className="space-y-8">
      <PollTicker />

      <section className="card p-6 sm:p-8">
        <div className="mb-2 inline-flex items-center gap-2 text-xs font-bold tracking-widest uppercase text-muted-stone dark:text-stone-400">
          <span className="h-1.5 w-1.5 rounded-full bg-civic-orange" aria-hidden="true" />
          <span>Official Civic Consultation · County of Nairobi</span>
        </div>
        <h1 className="font-serif text-3xl font-bold tracking-tight text-nairobi-deep dark:text-warm-sand sm:text-4xl">
          Your voice. Your ward. Your Nairobi.
        </h1>
        <p className="mt-3 text-base leading-relaxed text-stone-700 dark:text-stone-300">
          {t(lang, "home.heroBody")}
        </p>
        <div className="mt-4 border-l-2 border-stone-300 pl-3 py-0.5 text-xs text-muted-stone dark:border-white/20">
          {noEffectNotice(lang)}
        </div>
        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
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

      <section className="grid gap-5 sm:grid-cols-2">
        <div className="card">
          <h2 className="font-serif text-lg font-bold text-nairobi-deep dark:text-warm-sand">
            {t(lang, "home.howItWorks")}
          </h2>
          <ol className="mt-3.5 space-y-3 text-sm leading-relaxed">
            {STEP_KEYS.map((key, i) => (
              <li key={key} className="flex items-start gap-3">
                <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-nairobi-deep text-[11px] font-bold text-white dark:bg-stone-700">
                  {i + 1}
                </span>
                <span className="text-stone-700 dark:text-stone-300">{t(lang, key)}</span>
              </li>
            ))}
          </ol>
        </div>
        <div className="card flex flex-col justify-between">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-pink-50 px-2.5 py-0.5 text-[11px] font-bold text-pink-700 dark:bg-pink-950/40 dark:text-pink-300">
              National Government Affirmative Action Fund
            </div>
            <h2 className="mt-2 font-serif text-lg font-bold text-nairobi-deep dark:text-warm-sand">
              NGAAF Nairobi County
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-stone-700 dark:text-stone-300">
              {t(lang, "home.ngaafBody")}
            </p>
          </div>
          <Link href="/polls" className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-nairobi-deep underline hover:text-civic-orange dark:text-warm-sand dark:hover:text-civic-orange">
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

      <OfficeHelp />

      <ResidentAssist />

      <section className="border-t border-stone-200/90 pt-6 dark:border-white/10">
        <h2 className="font-serif text-base font-bold text-nairobi-deep dark:text-warm-sand">
          {t(lang, "home.privacyHeading")}
        </h2>
        <p className="mt-1 text-xs leading-relaxed text-muted-stone">{t(lang, "home.privacyBody")}</p>
        <div className="mt-3 flex flex-wrap gap-4 text-xs font-semibold text-stone-700 dark:text-stone-300">
          <Link className="underline hover:text-nairobi-deep dark:hover:text-warm-sand" href="/privacy">
            {t(lang, "home.privacyNotice")}
          </Link>
          <Link className="underline hover:text-nairobi-deep dark:hover:text-warm-sand" href="/methodology">
            {t(lang, "home.methodology")}
          </Link>
          <Link className="underline hover:text-nairobi-deep dark:hover:text-warm-sand" href="/delete-data">
            {t(lang, "home.deleteData")}
          </Link>
        </div>
      </section>
    </div>
  );
}
