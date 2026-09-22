import Link from "next/link";
import { redirect } from "next/navigation";
import { createSupabaseServerClient, createSupabaseServiceClient } from "@/lib/supabase-server";

async function requireStaff() {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL) {
    return { role: "admin" as const, preview: true };
  }
  const sb = createSupabaseServerClient();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) redirect("/admin/login");
  const svc = await createSupabaseServiceClient();
  const { data } = await svc.from("staff_profiles").select("role").eq("user_id", user.id).single();
  const role = (data as { role?: string } | null)?.role;
  if (role !== "viewer" && role !== "editor" && role !== "admin") {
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
    <div className="space-y-5">
      <nav aria-label="Admin" className="card flex flex-wrap gap-x-5 gap-y-2 text-sm font-semibold">
        <Link className="underline" href="/admin">Overview</Link>
        <Link className="underline" href="/admin/polls">Polls</Link>
        <Link className="underline" href="/admin/review">Open-text review</Link>
        <Link className="underline" href="/admin/anomalies">Anomalies</Link>
        <Link className="underline" href="/admin/exports">Exports</Link>
        <Link className="underline" href="/admin/reports">Reports</Link>
        <Link className="underline" href="/admin/settings">Settings</Link>
        <span className="ml-auto text-xs text-muted-stone">Role: {role}{preview ? " (preview — no backend)" : ""}</span>
      </nav>
      {children}
    </div>
  );
}
