import type { SupabaseClient } from "@supabase/supabase-js";
import { createSupabaseServiceClient } from "./supabase-server";
import { logError } from "./observability";

/** Durable abuse lanes — each has its own limit/window in env or defaults. */
export const RATE_LIMIT_LANES = {
  submission: "submission",
  registration: "registration",
  deletion: "deletion",
  assist: "assist",
  explain: "explain",
} as const;

export type RateLimitLane = (typeof RATE_LIMIT_LANES)[keyof typeof RATE_LIMIT_LANES];

export type RateLimitReserveResult =
  | { allowed: true; retryAfter: null }
  | { allowed: false; retryAfter: number };

type RpcReserveRow = { allowed?: boolean; retry_after?: number | null };

/** Normalizes PostgREST `reserve_rate_limit` payloads (jsonb object or JSON string). */
export function parseRateLimitReserve(data: unknown): RateLimitReserveResult | null {
  let row: unknown = data;
  if (typeof row === "string") {
    try {
      row = JSON.parse(row) as unknown;
    } catch {
      return null;
    }
  }
  if (!row || typeof row !== "object") return null;
  const o = row as RpcReserveRow;
  if (o.allowed === true) return { allowed: true, retryAfter: null };
  if (o.allowed === false) {
    const retry = Number(o.retry_after);
    return { allowed: false, retryAfter: Number.isFinite(retry) && retry > 0 ? Math.ceil(retry) : 60 };
  }
  return null;
}

/** Atomic reservation via Supabase RPC (requires migration 012). */
export async function reserveRateLimit(
  sb: SupabaseClient,
  input: { lane: RateLimitLane; ipDigest: string; max: number; windowSeconds: number }
): Promise<RateLimitReserveResult | null> {
  const { data, error } = await sb.rpc("reserve_rate_limit", {
    p_lane: input.lane,
    p_ip_digest: input.ipDigest,
    p_max: input.max,
    p_window_seconds: input.windowSeconds,
  });
  if (error) {
    logError("rate_limit.reserve_failed", error, { lane: input.lane });
    return null;
  }
  return parseRateLimitReserve(data);
}

export async function reserveRateLimitWithClient(
  input: Parameters<typeof reserveRateLimit>[1]
): Promise<RateLimitReserveResult | null> {
  try {
    const sb = await createSupabaseServiceClient();
    return reserveRateLimit(sb, input);
  } catch (err) {
    logError("rate_limit.client_unavailable", err);
    return null;
  }
}

export function retryAfterHeader(seconds: number): Record<string, string> {
  const safe = Math.max(1, Math.min(86400, Math.ceil(seconds)));
  return { "Retry-After": String(safe) };
}

/** Defaults aligned with existing resident paths (env overrides in callers). */
export const RATE_LIMIT_DEFAULTS = {
  submission: { windowSeconds: 60 * 60, envMax: "ANTI_ABUSE_MAX_PER_HOUR" as const, defaultMax: 500 },
  registration: { windowSeconds: 60 * 60, defaultMax: 30 },
  deletion: { windowSeconds: 60 * 60, defaultMax: 10 },
  assist: { windowSeconds: 10 * 60, envMax: "ASSIST_MAX_PER_10MIN" as const, defaultMax: 6 },
  explain: { windowSeconds: 10 * 60, envMax: "ASSIST_MAX_PER_10MIN" as const, defaultMax: 6 },
} as const;
