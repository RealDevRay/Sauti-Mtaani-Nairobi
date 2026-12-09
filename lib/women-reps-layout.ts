/** Child pages with their own h1 — skip the shared section hero in the layout. */
export function shouldShowWomenRepsSectionHeader(pathname: string | null | undefined): boolean {
  return pathname === "/women-representatives" || pathname === "/women-representatives/";
}
