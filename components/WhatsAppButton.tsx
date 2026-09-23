"use client";
import { useLang } from "@/lib/use-lang";

const OFFICE_WHATSAPP = "254796303101";

/**
 * Floating WhatsApp chat button rendered on every page (via app/layout.tsx).
 * Opens the official office account in a new tab with a prefilled greeting —
 * the chat itself happens inside WhatsApp; no conversation data touches this
 * app. Fixed position, high contrast, 56px touch target, respects
 * prefers-reduced-motion via the global CSS rules.
 */
export function WhatsAppButton() {
  const [lang] = useLang();
  const text =
    lang === "sw"
      ? "Habari Ofisi ya Mwakilishi wa Wanawake Nairobi, nina swali kuhusu Sauti Mtaani."
      : "Hello Office of the Nairobi Woman Representative, I have a question about Sauti Mtaani.";
  const href = `https://wa.me/${OFFICE_WHATSAPP}?text=${encodeURIComponent(text)}`;
  const label = lang === "sw" ? "Ongea nasi WhatsApp" : "Chat with us on WhatsApp";

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={label}
      title={label}
      className="fixed bottom-5 right-5 z-50 inline-flex h-14 w-14 items-center justify-center rounded-full bg-[#25D366] text-white shadow-lg transition-transform hover:scale-105 hover:shadow-xl focus-visible:outline-none active:scale-95"
      style={{ marginBottom: "env(safe-area-inset-bottom, 0px)" }}
    >
      <svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor" className="h-7 w-7">
        <path d="M12.04 2a9.9 9.9 0 00-8.6 14.95L2 22l5.2-1.37A9.9 9.9 0 102.4 12.04 9.9 9.9 0 0012.04 2zm0 1.8a8.1 8.1 0 110 16.2 8.07 8.07 0 01-4.12-1.12l-.3-.18-3.06.8.82-2.98-.2-.31a8.1 8.1 0 016.86-12.41zm-3.1 4.1c-.17 0-.45.06-.68.32-.23.26-.9.88-.9 2.15s.92 2.5 1.05 2.67c.13.17 1.82 2.94 4.55 3.99 2.27.87 2.73.7 3.22.65.5-.04 1.6-.65 1.83-1.28.22-.63.22-1.17.15-1.28-.06-.11-.23-.17-.5-.3-.26-.13-1.56-.77-1.8-.86-.24-.09-.42-.13-.6.13-.17.26-.68.86-.83 1.03-.15.17-.31.2-.57.06a7.4 7.4 0 01-2.18-1.35 8.2 8.2 0 01-1.51-1.88c-.15-.26-.02-.4.12-.53.11-.11.26-.3.4-.45.13-.15.17-.26.26-.43.09-.17.04-.32-.02-.45-.06-.13-.6-1.44-.83-1.97-.21-.52-.43-.45-.6-.46l-.51-.02z" />
      </svg>
    </a>
  );
}
