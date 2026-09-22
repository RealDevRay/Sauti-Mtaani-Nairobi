import { AdminShell } from "@/components/AdminShell";

/**
 * Staff-area layout. Lives inside the (staff) route group so /admin/login —
 * which must be reachable while signed out — never passes through the
 * auth-gated AdminShell (previously that wrapped the whole /admin segment and
 * redirected the login page to itself in an infinite loop).
 */
export default function StaffLayout({ children }: { children: React.ReactNode }) {
  return <AdminShell>{children}</AdminShell>;
}
