/** Client-side coarse signal helpers (no fingerprinting). */
export function uaFamilyOf(ua: string): string {
  const u = ua.toLowerCase();
  if (u.includes("edg")) return "edge";
  if (u.includes("opr") || u.includes("opera")) return "opera";
  if (u.includes("firefox") || u.includes("fxios")) return "firefox";
  if (u.includes("crios") || u.includes("chrome")) return "chrome";
  if (u.includes("safari")) return "safari";
  if (u.includes("samsungbrowser")) return "samsung";
  return "other";
}

export function screenClassOf(width: number): "small" | "medium" | "large" | "unknown" {
  if (!Number.isFinite(width) || width <= 0) return "unknown";
  if (width < 640) return "small";
  if (width < 1280) return "medium";
  return "large";
}
