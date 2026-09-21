# SECURITY.md

## Threat model
- **Untrusted browser**: client is never authoritative for IP/digests, voter UUID validity, duplicate decisions, poll state, rate limits, audit or aggregates. All enforced server-side.
- **Abuse**: repeat voting, scripting, shared-device stuffing, header spoofing. Mitigated by browser receipts (UX friction) + server digests + rate limits + UNIQUE constraints + anomaly signals.
- **Data exposure**: RLS denies anon/authenticated direct reads of voters, submissions, responses, security events, audit, deletion requests and staff profiles (except own row). Service-role key is server-only.
- **Staff misuse**: role separation (viewer/editor/admin), server-side checks on every admin route, append-only audit, exports via DTOs.

## Boundaries & secrets
- `SUPABASE_SERVICE_ROLE_KEY`, `IP_HASH_SALT`, `FINGERPRINT_HASH_SALT`, `CRON_SECRET` are server-only; never `NEXT_PUBLIC_*`. Validated in `lib/env.ts`.
- Security headers set in `next.config.mjs` (nosniff, restrictive referrer, DENY framing).
- Error states never expose stack traces, SQL, salts, digests or secrets.

## RLS summary (`supabase/migrations/001_init.sql`)
- anon/authenticated SELECT: polls (live/closed), questions/options of visible polls, consent versions, themes.
- `staff_profiles`: authenticated users read only their own row.
- Everything else: no client policies → service-role server layer only.
- Aggregate views (`v_poll_accepted_counts`, `v_choice_counts`, `v_rating_counts`) structurally exclude identity/security columns.

## Anti-abuse & rate limiting
- 10 attempts / IP digest / rolling 60 min (configurable via `ANTI_ABUSE_MAX_PER_HOUR`).
- `ALERT_VOTE_COUNT` / `ALERT_WINDOW_MINUTES` surface "Unusual activity detected" (signal, not fraud proof).
- Blocked attempts → `security_events`, never accepted submissions.

## Limitations (must review)
- Digests mitigate but cannot guarantee one-human-one-vote; shared devices/networks create ambiguity by design.
- Requires Supabase + Netlify credentials for production enforcement; local preview uses safe fallbacks.
- Needs legal/privacy review of consent text and ODPC registration number before launch.
