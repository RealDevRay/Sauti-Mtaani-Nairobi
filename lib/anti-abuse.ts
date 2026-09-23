import { createHash } from "crypto";

/** Normalize IPv4-mapped IPv6 and trim/zone-strip. */
export function normalizeIp(raw: string): string {
  let ip = raw.trim().toLowerCase();
  // Strip zone id
  const pct = ip.indexOf("%");
  if (pct >= 0) ip = ip.slice(0, pct);
  // ::ffff:a.b.c.d -> a.b.c.d
  if (ip.startsWith("::ffff:")) ip = ip.slice("::ffff:".length);
  return ip;
}

export function sha256Hex(input: string): string {
  return createHash("sha256").update(input, "utf8").digest("hex");
}

export function ipDigest(normalizedIp: string, salt: string): string {
  return sha256Hex(`${normalizedIp}:${salt}`);
}

/** Coarse browser-signal normalization — deliberately low-entropy. */
export interface BrowserSignal {
  uaFamily: string;
  screenClass: "small" | "medium" | "large" | "unknown";
  timezone: string;
  language: string;
}

export function normalizeBrowserSignal(s: BrowserSignal): string {
  const ua = s.uaFamily.trim().toLowerCase().slice(0, 40);
  const tz = s.timezone.trim().slice(0, 60);
  const lang = s.language.trim().toLowerCase().slice(0, 12).split(",")[0];
  return [ua, s.screenClass, tz, lang].join("|");
}

export function browserDigest(signal: BrowserSignal, salt: string): string {
  return sha256Hex(`${normalizeBrowserSignal(signal)}:${salt}`);
}

/** Map a raw UA string to a coarse family (no version granularity). */
export function uaFamilyOf(ua: string): string {
  const u = ua.toLowerCase();
  // Samsung Browser UAs contain "chrome" and "safari" tokens, so it must be
  // checked before either — otherwise it is always misclassified as chrome.
  if (u.includes("samsungbrowser")) return "samsung";
  if (u.includes("edg")) return "edge";
  if (u.includes("opr/") || u.includes("opera")) return "opera";
  if (u.includes("firefox") || u.includes("fxios")) return "firefox";
  if (u.includes("crios") || u.includes("chrome")) return "chrome";
  if (u.includes("safari")) return "safari";
  return "other";
}

export function screenClassOf(width: number): "small" | "medium" | "large" | "unknown" {
  if (!Number.isFinite(width) || width <= 0) return "unknown";
  if (width < 640) return "small";
  if (width < 1280) return "medium";
  return "large";
}

/**
 * Duplicate decision matrix (spec §7).
 * Returns: "allow" | "allow_flag_shared" | "allow_flag_resubmit" | "block"
 */
export function decideDuplicate(opts: {
  browserReceiptExists: boolean;
  ipMatch: boolean;
  browserMatch: boolean;
}): "allow" | "allow_flag_shared" | "allow_flag_resubmit" | "block" {
  const { browserReceiptExists, ipMatch, browserMatch } = opts;
  if (browserReceiptExists) return "block";
  if (ipMatch && browserMatch) return "block";
  if (!ipMatch && browserMatch) return "block"; // digest match survives IP change
  if (ipMatch && !browserMatch) return "allow_flag_shared";
  return "allow";
}
