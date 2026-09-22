"use client";
import { useState } from "react";
import { createSupabaseBrowserClient } from "@/lib/supabase-client";

export default function AdminLogin() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const sb = createSupabaseBrowserClient();
      const { error } = await sb.auth.signInWithOtp({
        email,
        // Lands on /auth/callback, which exchanges the one-time code for a
        // session and continues to /admin. Must be allowlisted in the Supabase
        // dashboard (Authentication → URL Configuration) or Supabase falls
        // back to the Site URL instead.
        options: { emailRedirectTo: `${window.location.origin}/auth/callback?next=/admin` },
      });
      if (error) throw error;
      setSent(true);
    } catch {
      setError("Could not send a sign-in link. Check Supabase configuration and try again.");
    } finally {
      setBusy(false);
    }
  }

  if (sent) {
    return (
      <div className="card" role="status">
        <h1 className="text-xl font-bold">Check your email</h1>
        <p className="mt-2 text-sm">A magic sign-in link was sent to {email}. Signing in does not by itself grant staff access — an administrator must assign your role.</p>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="card space-y-4">
      <h1 className="text-2xl font-extrabold text-nairobi-deep dark:text-warm-sand">Staff sign-in</h1>
      <p className="text-sm text-muted-stone">
        Supabase email magic link. Authentication does not equal authorization — staff
        roles (viewer / editor / admin) are checked server-side.
      </p>
      <div>
        <label htmlFor="email" className="label">Work email</label>
        <input id="email" type="email" required className="input" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
      </div>
      {error && <p role="alert" className="text-sm font-semibold text-red-700">{error}</p>}
      <button type="submit" disabled={busy} className="btn-primary w-full">
        {busy ? "Sending…" : "Send magic link"}
      </button>
    </form>
  );
}
