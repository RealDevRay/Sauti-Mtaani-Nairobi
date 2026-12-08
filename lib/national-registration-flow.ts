import { NATIONAL_PERFORMANCE_POLL_ID } from "./national-constants";
import { pollSlug } from "./poll-slug";
import { NATIONAL_PERFORMANCE_POLL_TITLE } from "./national-share";

export function nationalBallotPath(): string {
  return `/polls/${pollSlug(NATIONAL_PERFORMANCE_POLL_ID, NATIONAL_PERFORMANCE_POLL_TITLE)}`;
}

/** True when consent/register should collect Kenya county (and Nairobi ward if 047). */
export function isNationalRegistrationNext(nextPath: string): boolean {
  const path = nextPath.split("?")[0] ?? "";
  if (path.includes("/women-representatives")) return true;
  const ballot = nationalBallotPath();
  if (path === ballot || path.startsWith(`${ballot}/`)) return true;
  if (path.includes("women-representatives-performance")) return true;
  return false;
}

export function registrationScopeSuffix(
  nextPath: string,
  params?: { get: (key: string) => string | null }
): string {
  if (params?.get("scope") === "national" || params?.get("registerScope") === "national") {
    return "&scope=national";
  }
  return isNationalRegistrationNext(nextPath) ? "&scope=national" : "";
}