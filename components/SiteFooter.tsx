"use client";
import Link from "next/link";
import { t } from "@/lib/i18n";
import { useLang } from "@/lib/use-lang";
import { noEffectNotice } from "@/lib/consent";

export function SiteFooter() {
  const [lang] = useLang();
  const odpc = process.env.NEXT_PUBLIC_ODPC_NUMBER;
  const controller =
    process.env.NEXT_PUBLIC_CONTROLLER_NAME ??
    "Office of the Nairobi Woman Representative";
  const contact = process.env.NEXT_PUBLIC_CONTROLLER_CONTACT ?? "";
  return (
    <footer className="bg-nairobi-deep text-sm text-warm-sand">
      <div className="mx-auto grid max-w-4xl gap-6 px-4 py-8 sm:grid-cols-2 sm:px-6">
        <div>
          <p className="font-bold text-white">Sauti Mtaani Nairobi</p>
          <p className="mt-1 italic">{t(lang, "footer.tagline")}</p>
          <p className="mt-3 text-sm leading-relaxed">
            {t(lang, "footer.controller", { controller })}
            {contact ? (
              <>
                <br />
                {t(lang, "footer.contact", { contact })}
              </>
            ) : null}
          </p>
          <p className="mt-2 text-sm">
            {t(lang, "footer.odpcLabel")}{" "}
            {odpc ? t(lang, "footer.odpcRegistered", { n: odpc }) : t(lang, "footer.odpcUnregistered")}
          </p>
        </div>
        <nav aria-label={t(lang, "footer.navLabel")} className="flex flex-col gap-2 font-semibold">
          <Link className="hover:underline" href="/privacy">{t(lang, "home.privacyNotice")}</Link>
          <Link className="hover:underline" href="/delete-data">{t(lang, "home.deleteData")}</Link>
          <Link className="hover:underline" href="/methodology">{t(lang, "home.methodology")}</Link>
          <Link className="hover:underline" href="/about">{t(lang, "footer.about")}</Link>
          <Link className="text-warm-sand/60 hover:underline hover:text-warm-sand" href="/admin/login">{t(lang, "footer.staffSignIn")}</Link>
        </nav>
      </div>
      <div className="border-t border-white/20">
        <p className="mx-auto max-w-4xl px-4 py-4 text-sm leading-relaxed sm:px-6">
          {noEffectNotice(lang)} {t(lang, "footer.resultsCaveat")}
        </p>
      </div>
    </footer>
  );
}
