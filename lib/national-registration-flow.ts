import { NATIONAL_PERFORMANCE_POLL_ID } from "./national-constants";
import { pollSlug } from "./poll-slug";
import { NATIONAL_PERFORMANCE_POLL_TITLE } from "./national-share";

export function nationalBallotPath(): string {
  return `/polls/${pollSlug(NATIONAL_PERFORMANCE_POLL_ID, NATIONAL_PERFORMANCE_POLL_TITLE)}`;
}

export function isNationalBallotPath(pathname: string): boolean {
  const ref = pathname.split("/")[2];
  if (!pathname.startsWith("/polls/") || !ref) return false;
  return ref === NATIONAL_PERFORMANCE_POLL_ID || ref === nationalBallotPath().split("/")[2] ||
    ref.startsWith("women-representatives-performance-");
}

/** True when consent/register should collect Kenya county (and Nairobi ward if 047). */
export function isNationalRegistrationNext(nextPath: string): boolean {
  const path = nextPath.split("?")[0] ?? "";
  if (path.includes("/women-representatives")) return true;
  return isNationalBallotPath(path);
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
