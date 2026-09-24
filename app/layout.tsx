import type { Metadata, Viewport } from "next";
import "./globals.css";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { SlideshowBackground } from "@/components/SlideshowBackground";
import { WhatsAppButton } from "@/components/WhatsAppButton";
import { AuthRedirectListener } from "@/components/AuthRedirectListener";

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
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:bg-white focus:px-4 focus:py-2 focus:rounded"
        >
          Skip to main content
        </a>
        <SiteHeader />
        <AuthRedirectListener />
        {/* Programme slideshow behind every page (renders nothing until
            authorized photos exist in lib/programme-gallery.ts). */}
        <SlideshowBackground />
        <main id="main" className="mx-auto w-full max-w-4xl px-4 pb-16 pt-6 sm:px-6">
          {children}
        </main>
        <SiteFooter />
        {/* Official office WhatsApp chat, floating on every page. */}
        <WhatsAppButton />
      </body>
    </html>
  );
}
