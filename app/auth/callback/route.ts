import { NextResponse } from "next/server";
import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { safeNextPath } from "@/lib/flow";

/**
 * Supabase email-link landing: exchanges the one-time ?code= for a session
 * and securely sets session cookies on the HTTP redirect response.
 */
export async function GET(req: Request) {
  const url = new URL(req.url);
  const code = url.searchParams.get("code");
  const next = safeNextPath(url.searchParams.get("next"), "/admin");
  const origin = url.origin;

  const redirectUrl = new URL(next, origin);
  const response = NextResponse.redirect(redirectUrl);

  if (code) {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

    if (supabaseUrl && supabaseAnonKey) {
      const cookieHeader = req.headers.get("cookie") ?? "";
      const cookieMap = new Map<string, string>();
      cookieHeader.split(";").forEach((c) => {
        const [name, ...val] = c.trim().split("=");
        if (name) cookieMap.set(name, val.join("="));
      });

      const sb = createServerClient(supabaseUrl, supabaseAnonKey, {
        cookies: {
          getAll() {
            return Array.from(cookieMap.entries()).map(([name, value]) => ({ name, value }));
          },
          setAll(cookiesToSet: { name: string; value: string; options: CookieOptions }[]) {
            cookiesToSet.forEach(({ name, value, options }) => {
              response.cookies.set(name, value, options);
            });
          },
        },
      });

      try {
        await sb.auth.exchangeCodeForSession(code);
      } catch (err) {
        console.error("Code exchange failed:", err);
      }
    }
  }

  return response;
}
