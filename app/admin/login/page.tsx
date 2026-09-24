"use client";
import { useState } from "react";
import { createSupabaseBrowserClient } from "@/lib/supabase-client";

type AuthMode = "password" | "magic_link";

export default function AdminLogin() {
  const [mode, setMode] = useState<AuthMode>("password");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submitPassword(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const sb = createSupabaseBrowserClient();
      const { data, error: signInErr } = await sb.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (signInErr) throw signInErr;
      if (data?.session) {
        // Full page redirect so Next.js middleware and server layout receive cookies fresh
        window.location.href = "/admin";
      } else {
        throw new Error("No session created. Please check your credentials.");
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Authentication failed.";
      setError(
        msg === "Invalid login credentials"
          ? "Invalid email or password. If you haven't set a password yet, set it in Supabase Dashboard (Authentication → Users) or try Magic Link."
          : msg
      );
    } finally {
      setBusy(false);
    }
  }

  async function submitMagicLink(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const sb = createSupabaseBrowserClient();
      const { error: otpErr } = await sb.auth.signInWithOtp({
        email: email.trim(),
        options: { emailRedirectTo: `${window.location.origin}/auth/callback?next=/admin` },
      });
      if (otpErr) throw otpErr;
      setSent(true);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "";
      if (msg.toLowerCase().includes("rate limit") || msg.toLowerCase().includes("limit")) {
        setError("Supabase free email rate limit exceeded. Please sign in using your Password above instead!");
      } else {
        setError("Could not send a sign-in link. You can use Password sign-in instead.");
      }
    } finally {
      setBusy(false);
    }
  }

  if (sent) {
    return (
      <div className="card space-y-4" role="status">
        <h1 className="text-xl font-bold text-nairobi-deep dark:text-warm-sand">Check your email</h1>
        <p className="text-sm text-muted-stone">
          A magic sign-in link was sent to <strong className="text-nairobi-deep dark:text-warm-sand">{email}</strong>.
        </p>
        <button
          type="button"
          onClick={() => {
            setSent(false);
            setMode("password");
          }}
          className="btn-secondary text-sm"
        >
          &larr; Back to Password Sign-in
        </button>
      </div>
    );
  }

  return (
    <div className="card space-y-5 max-w-md mx-auto">
      <div>
        <h1 className="text-2xl font-extrabold text-nairobi-deep dark:text-warm-sand">Staff sign-in</h1>
        <p className="mt-1 text-sm text-muted-stone">
          Sauti Mtaani Nairobi admin portal. Sign in with your work email and password.
        </p>
      </div>

      <div className="flex border-b border-stone-200 dark:border-stone-700 text-sm font-semibold">
        <button
          type="button"
          onClick={() => {
            setMode("password");
            setError(null);
          }}
          className={`pb-2 px-3 border-b-2 transition-colors ${
            mode === "password"
              ? "border-nairobi-deep text-nairobi-deep dark:border-emerald-green dark:text-emerald-green"
              : "border-transparent text-muted-stone hover:text-stone-700 dark:hover:text-stone-300"
          }`}
        >
          Email & Password (Recommended)
        </button>
        <button
          type="button"
          onClick={() => {
            setMode("magic_link");
            setError(null);
          }}
          className={`pb-2 px-3 border-b-2 transition-colors ${
            mode === "magic_link"
              ? "border-nairobi-deep text-nairobi-deep dark:border-emerald-green dark:text-emerald-green"
              : "border-transparent text-muted-stone hover:text-stone-700 dark:hover:text-stone-300"
          }`}
        >
          Magic link
        </button>
      </div>

      {mode === "password" ? (
        <form onSubmit={submitPassword} className="space-y-4">
          <div>
            <label htmlFor="email" className="label">Work email</label>
            <input
              id="email"
              type="email"
              required
              className="input"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
              placeholder="e.g. rayklanderman@gmail.com"
            />
          </div>
          <div>
            <label htmlFor="password" className="label">Password</label>
            <input
              id="password"
              type="password"
              required
              className="input"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
              placeholder="••••••••••••"
            />
          </div>

          {error && <p role="alert" className="text-sm font-semibold text-red-700 dark:text-red-400">{error}</p>}

          <button type="submit" disabled={busy} className="btn-primary w-full">
            {busy ? "Signing in…" : "Sign in with Password"}
          </button>

          <p className="text-xs text-muted-stone text-center">
            Zero email rate limits. Works instantly 24/7.
          </p>
        </form>
      ) : (
        <form onSubmit={submitMagicLink} className="space-y-4">
          <div>
            <label htmlFor="otp-email" className="label">Work email</label>
            <input
              id="otp-email"
              type="email"
              required
              className="input"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
              placeholder="e.g. rayklanderman@gmail.com"
            />
          </div>

          {error && <p role="alert" className="text-sm font-semibold text-red-700 dark:text-red-400">{error}</p>}

          <button type="submit" disabled={busy} className="btn-primary w-full">
            {busy ? "Sending…" : "Send magic link"}
          </button>

          <p className="text-xs text-muted-stone text-center">
            Subject to Supabase hourly email quota.
          </p>
        </form>
      )}
    </div>
  );
}
