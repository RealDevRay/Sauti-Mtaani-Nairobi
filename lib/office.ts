/**
 * Single source of truth for reaching the office outside this app.
 * Used by the floating WhatsApp button, the bursary help card and the
 * resident assistant's grounding facts — one place to update the number.
 */

/** Official office WhatsApp/chat line (country code, no +). */
export const OFFICE_WHATSAPP = "254796303101";

export const OFFICE_WHATSAPP_DISPLAY = "+254 796 303 101";

export const OFFICE_ADDRESS_EN = "Woman Representative's Office, Komarock — Calvary Covenant Center, Nairobi";
export const OFFICE_ADDRESS_SW = "Ofisi ya Mwakilishi wa Wanawake, Komarock — Calvary Covenant Center, Nairobi";

export const OFFICE_MAP_URL =
  "https://www.google.com/maps/search/?api=1&query=Calvary+Covenant+Center+Komarock+Nairobi";

export function officeWhatsAppLink(text: string): string {
  return `https://wa.me/${OFFICE_WHATSAPP}?text=${encodeURIComponent(text)}`;
}

/**
 * Courteous open-ended WhatsApp greeting, bilingual.
 * Restores the "Hello Office…" courtesy while staying open-ended (trailing
 * space) so the resident completes their own question in WhatsApp.
 */
export const OFFICE_WHATSAPP_GREETING_EN =
  "Hello Office of the Woman Rep Nairobi County, I have a question about ";

export const OFFICE_WHATSAPP_GREETING_SW =
  "Habari Ofisi ya Mwakilishi wa Wanawake Kaunti ya Nairobi, nina swali kuhusu ";

export function officeWhatsAppGreeting(lang: "en" | "sw"): string {
  return lang === "sw" ? OFFICE_WHATSAPP_GREETING_SW : OFFICE_WHATSAPP_GREETING_EN;
}
