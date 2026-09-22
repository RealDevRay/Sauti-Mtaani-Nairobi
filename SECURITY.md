# SECURITY.md

## Threat model
- **Untrusted browser**: client is never authoritative for IP/digests, voter UUID validity, duplicate decisions, poll state, rate limits, audit or aggregates. All enforced server-side.
- **Abuse**: repeat voting, scripting, shared-device stuffing, header spoofing. Mitigated by browser receipts (UX friction) + server digests + rate limits + UNIQUE constraints + anomaly signals.
- **Data exposure**: RLS denies anon/authenticated direct reads of voters, submissions, responses, security events, audit, deletion requests and staff profiles (except own row). Service-role key is server-only.
- **Staff misuse**: role separation (viewer/editor/admin), server-side checks on every admin route, append-only audit, exports via DTOs.

## Staff access (email allowlist)
- Only addresses in `staff_allowlist` (migration 005) can ever hold a staff role. Any other signed-in address renders "Not authorized" and gets 403 from every admin API route — reports, graphs and exports included.
- First login provisions the `staff_profiles` row from the allowlist entry, so the allowlist stays the single onboarding list. Removing an address also deletes its provisioned profile, so revocation is real, not cosmetic. Every add/remove is audit-logged.
- Bootstrap: a database owner inserts the first address via SQL (`insert into staff_allowlist(email, role) …`); afterwards admins manage the list from `/admin/settings`. Keep at least two admins — removing your own address locks you out.

## Boundaries & secrets
- `SUPABASE_SERVICE_ROLE_KEY`, `IP_HASH_SALT`, `FINGERPRINT_HASH_SALT`, `CRON_SECRET`, `GROQ_API_KEY` are server-only; never `NEXT_PUBLIC_*`. Validated in `lib/env.ts`.
- Security headers set in `next.config.mjs` (nosniff, restrictive referrer, DENY framing).
- Error states never expose stack traces, SQL, salts, digests or secrets.
- Structured logging (`lib/observability.ts`) redacts identity-shaped keys (IP, digest, voter, name, email, phone, token, salt…) before serialization and emits single-line JSON — a caller mistake cannot leak PII into function logs.

## RLS summary (`supabase/migrations/001_init.sql`)
- anon/authenticated SELECT: polls (live/closed), questions/options of visible polls, consent versions, themes.
- `staff_profiles`: authenticated users read only their own row.
- Everything else: no client policies → service-role server layer only.
- Aggregate views (`v_poll_accepted_counts`, `v_choice_counts`, `v_rating_counts`) structurally exclude identity/security columns.
- `002_ai_assist.sql` adds `ai_suggestions` / `moderation_flags` with RLS enabled and **no** client policies: reachable only through service-role server routes.

## AI assist boundary (optional, Groq)
- Outbound payloads are bounded to: response text (locally scrubbed of obvious phone/email/ID patterns via `lib/ai/pii.ts`) + the fixed theme taxonomy, or already-suppressed theme counts. Never voter identity, digests, ward, consent timestamps or registration data.
- AI is advisory by construction: the suggestion endpoint performs no DB writes; tags are written only by `POST /api/admin/themes` with a staff session (so `assigned_by` is a real staff user).
- Guardrails: one cached suggestion row per response (idempotent — refreshes never re-call the provider), a rolling 24h call budget metered from `audit_log`, per-request timeout, and moderation that can never remove a heuristic-found signal.
- The cron pre-filter (`/api/cron/moderation`) fails closed: no `CRON_SECRET` configured → 501, no work, so it can never act as an unauthenticated cost amplifier.
- The public assist endpoint (`/api/assist/ask`) fails closed on DB unavailability: no Supabase, no AI call (availability-over-accounting fail-open applies to staff-only AI routes only, where the caller is authenticated + role-checked). Theme assignment (`POST /api/admin/themes`) uses one batched insert with error checking and writes no audit entry on failure, so a partial write is never recorded as success.

## Anti-abuse & rate limiting
- 10 attempts / IP digest / rolling 60 min (configurable via `ANTI_ABUSE_MAX_PER_HOUR`).
- `ALERT_VOTE_COUNT` / `ALERT_WINDOW_MINUTES` surface "Unusual activity detected" (signal, not fraud proof).
- Blocked attempts → `security_events`, never accepted submissions.
- Rate limits are check-then-act (count, then insert in `lib/submission.ts` and `lib/assist-service.ts`): concurrent requests can all pass the same check. Duplicate *votes* stay race-safe via `UNIQUE(poll_id, voter_id)` / `UNIQUE(poll_id, browser_digest)`; the exposure is a burst of attempts, not a stuffed ballot. A `SECURITY DEFINER` count-and-insert function would close it.

## Limitations (must review)
- Digests mitigate but cannot guarantee one-human-one-vote; shared devices/networks create ambiguity by design.
- Requires Supabase + Netlify credentials for production enforcement; local preview uses safe fallbacks.
- Needs legal/privacy review of consent text and ODPC registration number before launch.
