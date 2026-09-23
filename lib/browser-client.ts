/** Client-side coarse signal helpers (no fingerprinting). */
export function uaFamilyOf(ua: string): string {
  const u = ua.toLowerCase();
  // Samsung Browser UAs contain "chrome" and "safari" tokens — check first.
  // Must mirror lib/anti-abuse.ts exactly; the server re-derives the digest.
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
