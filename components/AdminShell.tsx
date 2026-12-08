import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase-server";
import { isSupabaseConfigured } from "@/lib/env";
import { getStaffRoleForUser, type StaffRole } from "@/lib/staff";
import { TabNav } from "./TabNav";
import { Badge } from "./Badge";
import { ADMIN_TABS } from "@/lib/admin-nav";

async function requireStaff(): Promise<{ role: StaffRole | "admin" | null; preview: boolean }> {
  if (!isSupabaseConfigured()) {
    return { role: "admin" as const, preview: true };
  }
  const sb = createSupabaseServerClient();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) redirect("/admin/login");
  // Profile row first, email-allowlist fallback for first login. Anything else
  // renders "Not authorized" with zero data access.
  const role = await getStaffRoleForUser(user.id, user.email ?? null);
  if (!role) {
    return { role: null, preview: false };
  }
  return { role, preview: false };
}

export async function AdminShell({ children }: { children: React.ReactNode }) {
  const { role, preview } = await requireStaff();
  if (!role) {
    return (
      <div className="card" role="alert">
        <h1 className="text-xl font-bold">Not authorized</h1>
        <p className="mt-2 text-sm">
          You are signed in, but no staff role is assigned to your account. Contact an
          administrator.
        </p>
      </div>
    );
  }
  return (
    <div className="space-y-6">
      <div className="card flex flex-wrap items-center gap-3">
        <TabNav items={ADMIN_TABS} ariaLabel="Admin" />
        <span className="ml-auto"><Badge>Role: {role}{preview ? " (preview — no backend)" : ""}</Badge></span>
      </div>
      {children}
    </div>
  );
}
