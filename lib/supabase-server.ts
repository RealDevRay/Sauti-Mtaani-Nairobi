import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { cookies } from "next/headers";

/**
 * Every Supabase request bypasses Next.js's Data Cache.
 *
 * Next.js caches `fetch` GETs issued from Server Components and route handlers
 * by default, and every Supabase read is such a GET. Without this override the
 * cache outlives the data: the 2027 ranking poll was present in the database
 * but rendered nowhere for hours, `/results/<id>` returned 404 for a poll that
 * existed, and live tallies could not move after the first render of a URL.
 * `dynamic = "force-dynamic"` on a route does not undo it — the Data Cache is
 * keyed by request URL, not by route config.
 *
 * Never cached, and never cacheable:
 * - tallies and poll lists (a stale count is a wrong count),
 * - `auth.getUser()` (a cached answer is a stale session decision),
 * - moderation/audit/settings reads that gate behaviour.
 */
const noStoreFetch: typeof fetch = (input, init) =>
  fetch(input, { ...init, cache: "no-store" });

/** Supabase client for Server Components / Server Actions / Route Handlers. */
export function createSupabaseServerClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anon) throw new Error("Supabase is not configured");
  const cookieStore = cookies();
  return createServerClient(url, anon, {
    global: { fetch: noStoreFetch },
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet: { name: string; value: string; options: CookieOptions }[]) {
        try {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options)
          );
        } catch {
          // ignore when called from a Server Component
        }
      },
    },
  });
}

/** Service-role client — SERVER ONLY. Never import into client components. */
export async function createSupabaseServiceClient() {
  const { createClient } = await import("@supabase/supabase-js");
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const service = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !service) throw new Error("Service role is not configured");
  return createClient(url, service, {
    auth: { autoRefreshToken: false, persistSession: false },
    global: { fetch: noStoreFetch },
  });
}
