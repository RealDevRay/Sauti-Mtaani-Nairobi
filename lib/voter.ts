import { cookies } from "next/headers";
import { randomUUID } from "crypto";

const VOTER_COOKIE = "smn_voter";
const ONE_YEAR = 60 * 60 * 24 * 365;

/** Get or create the local voter UUID (stored in an HttpOnly cookie + localStorage mirror). */
export function getOrCreateVoterUuid(): string {
  const store = cookies();
  const existing = store.get(VOTER_COOKIE)?.value;
  if (existing && /^[0-9a-f-]{36}$/i.test(existing)) return existing;
  const id = randomUUID();
  try {
    store.set(VOTER_COOKIE, id, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: ONE_YEAR,
    });
  } catch {
    // called from a Server Component — cookie write ignored; client will set localStorage mirror
  }
  return id;
}

export function getVoterUuid(): string | null {
  try {
    return cookies().get(VOTER_COOKIE)?.value ?? null;
  } catch {
    return null;
  }
}

/** Valid UUID in the HttpOnly voter cookie, or null (API routes). */
export function getValidatedVoterUuidFromCookies(): string | null {
  const value = getVoterUuid();
  if (value && /^[0-9a-f-]{36}$/i.test(value)) return value;
  return null;
}

export const VOTER_COOKIE_NAME = VOTER_COOKIE;
