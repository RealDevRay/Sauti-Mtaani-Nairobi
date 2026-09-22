import { normalizeIp, sha256Hex } from "./anti-abuse";

/**
 * Platform-specific client-address extraction (Netlify production hosting).
 *
 * Trust rule: headers are only honored when the code is provably running in
 * the Netlify runtime (`NETLIFY === "true"`, set by Netlify's build/function
 * environment). There, `x-nf-client-connection-ip` is authored by Netlify's
 * edge — not by the browser. Everywhere else (local dev, unknown hosts) all
 * headers are treated as attacker-controlled and the result is null.
 *
 * `X-Forwarded-For` and other generic forwarding headers are NEVER read.
 */
export function extractTrustedClientIp(
  headers: Headers,
  env: Record<string, string | undefined>
): string | null {
  if (env.NETLIFY !== "true") return null;
  const raw = headers.get("x-nf-client-connection-ip");
  if (!raw) return null;
  const first = raw.split(",")[0].trim();
  if (!/^([0-9a-fA-F:.]+)(%\w+)?$/.test(first)) return null;
  const normalized = normalizeIp(first);
  if (normalized.length === 0 || normalized.length > 64) return null;
  return normalized;
}

/**
 * Rate-limit bucket digest. The input must already be a normalized IP from a
 * trusted source (see extractTrustedClientIp) or null when no trustworthy
 * address exists. Raw IPs never leave this boundary — only the salted digest
 * is persisted or compared.
 */
export function digestForRateLimit(normalizedIp: string | null, salt: string): string {
  // Deliberate: X-Forwarded-For is never trusted, so off-Netlify every client
  // shares one "no-ip" bucket. Correct (no spoofable input), but coarse — one
  // bucket for everyone in any non-Netlify deployment.
  if (!normalizedIp) return sha256Hex(`no-ip:${salt}`);
  return sha256Hex(`${normalizedIp}:${salt}`);
}
