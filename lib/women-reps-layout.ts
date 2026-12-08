const RESERVED_SEGMENTS = new Set(["poll", "results", "about", "evidence", "methodology"]);

/** Child pages with their own h1 — skip the shared section hero in the layout. */
export function shouldShowWomenRepsSectionHeader(pathname: string | null | undefined): boolean {
  if (!pathname?.startsWith("/women-representatives")) return true;
  if (pathname === "/women-representatives") return true;

  if (pathname === "/women-representatives/results" || pathname.startsWith("/women-representatives/results/")) {
    return false;
  }
  if (pathname === "/women-representatives/about") return false;

  const segment = pathname.slice("/women-representatives/".length).split("/")[0];
  if (segment && !RESERVED_SEGMENTS.has(segment) && !pathname.slice("/women-representatives/".length).includes("/")) {
    return false;
  }

  return true;
}