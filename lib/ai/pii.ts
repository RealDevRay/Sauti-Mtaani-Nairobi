/**
 * Local, dependency-free sensitive-pattern scanning.
 *
 * Purpose is two-fold:
 *  1. Reduce the chance that a resident's incidental PII (a phone number they
 *     typed into free text) is forwarded to a third-party model provider.
 *  2. Feed the moderation pre-filter with a deterministic, offline signal that
 *     works even when no AI key is configured.
 *
 * This is a coarse signal, never a claim of complete PII removal.
 */

export interface SensitiveHits {
  email: boolean;
  url: boolean;
  phone: boolean;
  nationalId: boolean;
}

export interface SensitiveScan {
  hits: SensitiveHits;
  /** Text with detected patterns replaced by neutral placeholders. */
  redacted: string;
  /** True when at least one pattern was found. */
  any: boolean;
}

const PLACEHOLDERS: Record<keyof SensitiveHits, string> = {
  email: "[email removed]",
  url: "[link removed]",
  phone: "[phone removed]",
  nationalId: "[number removed]",
};

/**
 * Ordered so that contact details are removed before the generic digit rule
 * runs (which would otherwise chop phone numbers into stray fragments).
 */
const PATTERNS: { key: keyof SensitiveHits; re: RegExp; flags: string }[] = [
  { key: "email", re: /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, flags: "g" },
  { key: "url", re: /(?:https?:\/\/|www\.)[^\s]+/g, flags: "gi" },
  // Kenyan mobile formats: 07xx/01xx xxx xxx, +254 7xx…, 2547xxxxxxxx
  { key: "phone", re: /(?:\+?254|0)[\s.-]?[17]\d{2}[\s.-]?\d{3}[\s.-]?\d{3}\b/g, flags: "g" },
  // Standalone 7–9 digit runs (typical national ID / member number shapes).
  { key: "nationalId", re: /\b\d{7,9}\b/g, flags: "g" },
];

export function scanSensitive(text: string): SensitiveScan {
  const hits: SensitiveHits = { email: false, url: false, phone: false, nationalId: false };
  if (typeof text !== "string" || text.length === 0) {
    return { hits, redacted: "", any: false };
  }
  let working = text;
  for (const { key, re } of PATTERNS) {
    const rx = new RegExp(re.source, re.flags);
    if (rx.test(working)) {
      hits[key] = true;
      working = working.replace(new RegExp(re.source, re.flags), PLACEHOLDERS[key]);
    }
  }
  return { hits, redacted: working, any: Object.values(hits).some(Boolean) };
}

/** Convenience: redacted text only. */
export function redactSensitive(text: string): string {
  return scanSensitive(text).redacted;
}
