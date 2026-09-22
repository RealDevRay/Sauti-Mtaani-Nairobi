import type { TabItem } from "../components/TabNav";

/** Single source for the admin tab strip — AdminShell and breadcrumbs read this. */
export const ADMIN_TABS: TabItem[] = [
  { href: "/admin", label: "Overview" },
  { href: "/admin/polls", label: "Polls" },
  { href: "/admin/review", label: "Open-text review" },
  { href: "/admin/reports", label: "Reports" },
  { href: "/admin/anomalies", label: "Anomalies" },
  { href: "/admin/exports", label: "Exports" },
  { href: "/admin/settings", label: "Settings" },
];
