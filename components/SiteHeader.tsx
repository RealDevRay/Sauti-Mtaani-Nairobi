import Link from "next/link";
import { BrandMark } from "./BrandMark";
import { LanguageToggle } from "./LanguageToggle";

export function SiteHeader() {
  return (
    <header className="bg-gradient-to-br from-nairobi-deep to-[#0d2b23] text-white shadow-md">
      <div className="mx-auto max-w-4xl px-4 py-5 sm:px-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <Link href="/" className="flex items-start gap-3">
            <BrandMark className="-mt-1 shrink-0" />
            <span className="block">
              <span className="block text-2xl font-extrabold tracking-wide">SAUTI MTAANI</span>
              <span className="block text-lg font-bold tracking-[0.2em] text-gov-green">NAIROBI</span>
              <span className="mt-1 block text-sm italic text-warm-sand">
                Your voice. Your ward. Your Nairobi.
              </span>
            </span>
          </Link>
          <LanguageToggle variant="inverted" className="rounded-lg bg-white/10 px-3 py-2" />
        </div>
        <p className="mt-3 border-t border-white/20 pt-3 text-xs leading-relaxed text-warm-sand">
          Office of the Nairobi Woman Representative
          <br />
          Hon. Esther Passaris
          <br />
          <span className="inline-flex items-center gap-1">
            <span className="inline-block h-2 w-2 rounded-full bg-office-orange" aria-hidden="true" />
            NGAAF Patron, Nairobi County
          </span>
        </p>
        <nav aria-label="Primary" className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-sm font-semibold">
          <Link className="underline-offset-4 hover:underline" href="/polls">Polls</Link>
          <Link className="underline-offset-4 hover:underline" href="/results">Live results</Link>
          <Link className="underline-offset-4 hover:underline" href="/methodology">Methodology</Link>
          <Link className="underline-offset-4 hover:underline" href="/privacy">Privacy</Link>
        </nav>
      </div>
    </header>
  );
}
