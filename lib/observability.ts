/**
 * Minimal, dependency-free structured logging for a privacy-mandated platform.
 *
 * Rules (see SECURITY.md / DECISIONS.md):
 * - Never log raw network addresses, voter IDs, names, digests, cookies, tokens
 *   or salts. Metadata keys matching a sensitive pattern are redacted *before*
 *   serialization, so a caller mistake cannot leak identity data into logs.
 * - Every function is total: logging must never throw into a request path.
 * - Output is single-line JSON on console.error / console.log, which Netlify
 *   surfaces in function logs without any third-party SDK.
 */

const SENSITIVE_KEY_PATTERNS: RegExp[] = [
  /ip/i,
  /digest/i,
  /voter/i,
  /first_?name/i,
  /surname/i,
  /email/i,
  /phone/i,
  /msisdn/i,
  /national_?id/i,
  /\bid_?number/i,
  /passport/i,
  /address/i,
  /gps/i,
  /cookie/i,
  /token/i,
  /secret/i,
  /salt/i,
  /password/i,
  /authorization/i,
  /api_?key/i,
  /fingerprint/i,
  /user_?agent/i,
];

const REDACTED = "[redacted]";
const MAX_VALUE_CHARS = 300;
const MAX_DEPTH = 4;

/** True when a metadata key must never be serialized. */
export function isSensitiveKey(key: string): boolean {
  return SENSITIVE_KEY_PATTERNS.some((re) => re.test(key));
}

/** Errors are reduced to a short single-line message; stack traces never ship. */
export function safeMessage(err: unknown): string {
  try {
    const raw =
      err instanceof Error
        ? err.message
        : typeof err === "string"
          ? err
          : err && typeof err === "object" && "message" in err
            ? String((err as { message?: unknown }).message ?? "unknown error")
            : String(err);
    const oneLine = raw.replace(/\s+/g, " ").trim();
    return oneLine.length > MAX_VALUE_CHARS ? `${oneLine.slice(0, MAX_VALUE_CHARS)}…` : oneLine;
  } catch {
    return "unserializable error";
  }
}

function redactValue(value: unknown, depth: number): unknown {
  if (value === null || value === undefined) return value;
  if (typeof value === "string") {
    return value.length > MAX_VALUE_CHARS ? `${value.slice(0, MAX_VALUE_CHARS)}…` : value;
  }
  if (typeof value === "number" || typeof value === "boolean") return value;
  if (typeof value === "bigint") return value.toString();
  if (typeof value === "function" || typeof value === "symbol") return "[unsupported]";
  if (Array.isArray(value)) {
    if (depth >= MAX_DEPTH) return "[truncated]";
    return value.slice(0, 20).map((v) => redactValue(v, depth + 1));
  }
  if (typeof value === "object") {
    if (depth >= MAX_DEPTH) return "[truncated]";
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      out[k] = isSensitiveKey(k) ? REDACTED : redactValue(v, depth + 1);
    }
    return out;
  }
  return "[unsupported]";
}

/** Deep-clone metadata with sensitive keys redacted and long values truncated. */
export function redactMeta(meta: Record<string, unknown> | undefined): Record<string, unknown> {
  if (!meta) return {};
  try {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(meta)) {
      out[k] = isSensitiveKey(k) ? REDACTED : redactValue(v, 0);
    }
    return out;
  } catch {
    return { meta: "[unserializable]" };
  }
}

type Level = "error" | "warn" | "info";

function emit(level: Level, scope: string, message: string, meta?: Record<string, unknown>) {
  try {
    const payload = {
      level,
      scope,
      message,
      ts: new Date().toISOString(),
      ...redactMeta(meta),
    };
    const line = JSON.stringify(payload);
    if (level === "info") console.log(line);
    else console.error(line);
  } catch {
    // Logging is best-effort and must never break the primary flow.
  }
}

export function logError(scope: string, err: unknown, meta?: Record<string, unknown>) {
  emit("error", scope, safeMessage(err), meta);
}

export function logWarn(scope: string, message: string, meta?: Record<string, unknown>) {
  emit("warn", scope, safeMessage(message), meta);
}

export function logInfo(scope: string, message: string, meta?: Record<string, unknown>) {
  emit("info", scope, safeMessage(message), meta);
}
