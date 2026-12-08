import type { Metadata, Viewport } from "next";
import { cookies } from "next/headers";
import "./globals.css";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { WhatsAppButton } from "@/components/WhatsAppButton";
import { ParticipationNotice } from "@/components/ParticipationNotice";
import { AuthRedirectListener } from "@/components/AuthRedirectListener";
import { resolveLang, LANG_COOKIE } from "@/lib/lang-cookie";
import { t } from "@/lib/i18n";

const SITE_TITLE = "Sauti Mtaani Nairobi — Your voice. Your ward. Your Nairobi.";
const SITE_DESCRIPTION =
  "Official resident feedback platform for the Office of the Nairobi Woman Representative, Hon. Esther Passaris (NGAAF Patron, Nairobi County). Share your priorities on representation, NGAAF programmes and ward needs.";

export const metadata: Metadata = {
  metadataBase: new URL("https://www.sautimtaani.site"),
  title: SITE_TITLE,
  description: SITE_DESCRIPTION,
  openGraph: {
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    url: "https://www.sautimtaani.site",
    type: "website",
    locale: "en_KE",
    siteName: "Sauti Mtaani Nairobi",
    images: [{ url: "/opengraph-image", width: 1200, height: 630, alt: SITE_TITLE }],
  },
  twitter: {
    card: "summary_large_image",
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    images: ["/opengraph-image"],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const lang = resolveLang(cookies().get(LANG_COOKIE)?.value);
  return (
    <html lang={lang}>
      <body>
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:absolute focus:z-[60] focus:top-2 focus:left-2 focus:bg-white focus:px-4 focus:py-2 focus:rounded focus:text-nairobi-deep dark:focus:bg-charcoal dark:focus:text-warm-sand"
        >
          {t(lang, "a11y.skipToMain")}
        </a>
        <SiteHeader />
        <AuthRedirectListener />
        <main id="main" className="content-width overflow-x-clip pb-28 pt-5 sm:pb-32 sm:pt-6">
          {children}
        </main>
        <SiteFooter />
        {/* Reserves scroll space so footer links stay above the fixed participation bar */}
        <div className="smn-fixed-bottom-spacer" aria-hidden="true" />
        <ParticipationNotice />
        <div id="smn-whatsapp-root" className="contents" aria-hidden="true" />
        <WhatsAppButton />
      </body>
    </html>
  );
}
