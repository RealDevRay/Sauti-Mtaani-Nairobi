import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase-server";
import { safeNextPath } from "@/lib/flow";

/**
 * Supabase email-link landing: exchanges the one-time ?code= for a session
 * (the PKCE verifier lives in cookies via createBrowserClient) and continues
 * to ?next=. Without this exchange the link just drops an unusable code on a
 * page and sign-in silently never completes.
 */
export async function GET(req: Request) {
  const url = new URL(req.url);
  const code = url.searchParams.get("code");
  const next = safeNextPath(url.searchParams.get("next"), "/admin");
  if (code) {
    const sb = createSupabaseServerClient();
    await sb.auth.exchangeCodeForSession(code);
  }
  return NextResponse.redirect(new URL(next, url.origin));
}
