# DECISIONS.md

## Architecture choices
1. **Next.js 14 App Router + Server Components/Actions** for minimal public JS; Recharts dynamically imported (`ssr:false`) so the voting flow stays lean.
2. **Supabase Postgres + RLS**: anon SELECT only on published content; all mutations via service-role server routes with Zod validation and server-side role checks.
   **Admin routes live under the `(staff)` route group** (`app/admin/(staff)/...`) so the auth-gated `AdminShell` never wraps `/admin/login` — wrapping the whole `/admin` segment redirected the sign-in page to itself in an infinite loop. URLs are unchanged (route groups are URL-invisible).
3. **Duplicate mitigation is described honestly** as mitigation, never "one person one vote".
4. **Ward list**: IEBC-structure-based slugs across 17 constituencies; codes are local slugs, NOT official IEBC numeric codes. Verify against the IEBC gazette before official use (see `lib/nairobi-wards.ts`).
5. **Photographs of the office holder in programme settings**: authorized assets supplied and approved by the Office (date/recipient recorded with the assets); the no-photograph rule still holds for the header, the icon and the OG image (`app/icon.svg`, `app/opengraph-image.tsx`). Until approved assets land, `PROGRAMME_PHOTOS` stays empty and the slideshow renders nothing. Safeguarding: written consent for any other identifiable person, no identifiable children, no identifiable GBV or PWD programme beneficiaries (venue/staff/wide non-identifying shots only) — recorded alongside each asset, not in code.
6. **System font stack** (no external font latency); brand tokens in `tailwind.config.ts`.
7. **Unconfigured-backend fallback**: public pages render from `SEED_POLLS` so the product is reviewable without credentials; writes fail safely with clear messages.

## DPIA-style review
- **Re-identification / small cells**: public minimum cell = 10, enforced in `lib/aggregates.ts` (API boundary). Demographic tallies computed server-side from snapshots; raw text never published — only staff-reviewed aggregate themes.
- **Network-derived identifiers**: only `SHA-256(normalized_ip + salt)` persisted; raw IP exists transiently (Netlify trusted request context only, via `extractTrustedClientIp` in `lib/network.ts`) and is never logged/stored. `X-Forwarded-For` and similar headers are never trusted.
- **Browser signals**: deliberately coarse (UA family, screen class, timezone, language); no canvas/WebGL/audio/font/plugin enumeration. Salted/hashed server-side; raw components never persisted.
- **Shared networks**: IP-only match with a different browser digest is allowed and flagged (`shared_network_or_repeat_ip` → `resubmission_suspected=true`), so cyber-cafés / shared Wi-Fi are not disenfranchised.
- **Open-text identification**: raw text visible only to editor+ staff without identity columns; public sees reviewed themes. Reviewers must not infer affiliation, voting intention, ethnicity or religion. Raw open text is not anonymous at the database level (`responses.submission_id` → `poll_submissions.voter_id` → `voters`): never prompt residents for allegations against named officials, keep sensitive prevalence questions (e.g. "were you asked for money") as plain yes/no with an opt-out and no free-text field, and keep open-text prompts to priorities and service quality.
- **GBV framing**: ask only about awareness of where a survivor can get help, never about personal experience, and attach a support contact regardless of the answer. This platform has no safeguarding pathway or trained responders, so disclosure must never be invited.
- **Coercion / eligibility**: participation and answers never affect NGAAF, bursaries, services or benefits. Stated in consent, footer, landing, methodology and registration UI.
- **Retention**: 24-month default (`app_settings.retention_months`); deletion requests processed by admins with audit entries.
- **AI processing (Groq, optional)**: outbound payloads are limited to response text (with obvious phone/email/ID patterns scrubbed locally in `lib/ai/pii.ts`) plus the fixed theme taxonomy or already-suppressed theme counts. Never voter identity, digests, ward, consent timestamps or registration data. AI output is advisory: theme suggestions and moderation flags are stored per-response in service-role-only tables (`ai_suggestions`, `moderation_flags`) and never alter public content. Every AI call is audited and metered against a daily budget; without `GROQ_API_KEY` no outbound AI call can occur.

## Recorded trade-offs
- Local-dev has no trustworthy remote IP (Next dev server); rate limiting still applies per browser digest + a `no-ip` bucket. Production uses the platform edge-authored header gated on its runtime marker — `x-nf-client-connection-ip` behind `NETLIFY`, `x-real-ip` behind `VERCEL` (see `lib/network.ts`).
- Answer inserts clean up the parent submission on partial failure (no partial completed poll), with DB UNIQUE constraints as the race guard.
- Audit writes are best-effort (never break primary flow); DB trigger keeps `audit_log` append-only. Failures are surfaced as structured `console.error` lines (`lib/observability.ts`) so an audit outage is visible in Netlify function logs rather than silent.
- Poll editing after responses exist is block-and-version: a poll's questions are frozen once responses exist (results must mean what they said), and admins create a versioned draft copy via `POST /api/admin/polls/[id]/version` instead of editing in place.
- Dark mode follows `prefers-color-scheme` (media query, no JS/toggle); light remains the designed default and civic-orange stays the constant accent.
- Bilingual support covers UI chrome + consent notice (English/Kiswahili); DB-stored poll content stays in its authored language. Full i18n deferred deliberately.
- Logging redacts identity-shaped keys (IP, digest, voter, email, phone, token…) before serialization, so a caller mistake cannot leak PII into function logs; no third-party observability SDK is bundled.
