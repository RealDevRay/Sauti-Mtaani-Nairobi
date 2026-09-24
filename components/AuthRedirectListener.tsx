"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { createSupabaseBrowserClient } from "@/lib/supabase-client";

/**
 * Global authentication redirect listener.
 *
 * Handles edge-cases with Supabase magic links:
 * 1. If Supabase stripped emailRedirectTo and landed on "/" with ?code=...
 *    -> Forwards seamlessly to /auth/callback?code=...&next=/admin
 * 2. If Supabase returned an implicit-flow hash on "/" (#access_token=...)
 *    -> Supabase browser client captures the tokens, and listener redirects to /admin
 * 3. If signed-in staff visits /admin/login
 *    -> Automatically advances to /admin
 */
export function AuthRedirectListener() {
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (typeof window === "undefined") return;

    // 1. If we landed on "/" with a ?code= parameter from a Supabase magic link
    const searchParams = new URLSearchParams(window.location.search);
    const code = searchParams.get("code");
    if (code && pathname === "/") {
      const next = searchParams.get("next") ?? "/admin";
      window.location.replace(`/auth/callback?code=${encodeURIComponent(code)}&next=${encodeURIComponent(next)}`);
      return;
    }

    // 2. If we landed with an access_token hash (#access_token=...)
    const hash = window.location.hash;
    const isTokenHash = hash.includes("access_token=") || hash.includes("type=magiclink");

    let sb: ReturnType<typeof createSupabaseBrowserClient> | null = null;
    try {
      sb = createSupabaseBrowserClient();
    } catch {
      return;
    }

    if (!sb) return;

    if (isTokenHash) {
      // Allow the client library a brief moment to parse and set session tokens from the hash
      const checkSession = async () => {
        const { data: { session } } = await sb!.auth.getSession();
        if (session) {
          window.location.replace("/admin");
        }
      };
      checkSession();
    }

    // 3. Listen to auth state changes across the browser
    const { data: { subscription } } = sb.auth.onAuthStateChange((event, session) => {
      if (session && (event === "SIGNED_IN" || event === "TOKEN_REFRESHED")) {
        // If the user just signed in or landed on homepage with active magic link session
        if (isTokenHash || pathname === "/admin/login") {
          window.location.replace("/admin");
        }
      }
    });

    return () => {
      subscription.unsubscribe();
    };
  }, [pathname, router]);

  return null;
}
