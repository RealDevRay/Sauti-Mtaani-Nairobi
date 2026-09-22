# Sauti Mtaani Nairobi

**Your voice. Your ward. Your Nairobi.**

Official resident feedback platform for the **Office of the Nairobi Woman Representative, Hon. Esther Passaris** (NGAAF Patron, Nairobi County) — collecting structured feedback on representation, office responsiveness, NGAAF programmes and ward priorities, with privacy-safe aggregate intelligence for authorized staff.

> Participation in these polls has no effect on eligibility for bursaries, NGAAF programmes, government assistance, public services, opportunities, or benefits.

## Quick start

```bash
cp .env.local.example .env.local   # fill in Supabase + salts
npm install
npm run dev                        # http://localhost:3000
```

## Supabase setup

1. Create a project at https://supabase.com.
2. In the SQL editor, run `supabase/migrations/001_init.sql`, then `supabase/migrations/002_ai_assist.sql` (optional AI-assist tables), then `supabase/seed.sql`.
3. Enable **Email** auth provider (magic links). No SMS needed.
4. Create your first staff row manually (service-role / SQL editor):
   ```sql
   insert into staff_profiles(user_id, role) values ('<auth-user-uuid>', 'admin');
   ```
5. Set env vars (see `.env.local.example`). `IP_HASH_SALT` and `FINGERPRINT_HASH_SALT` must each be ≥16 random chars:
   ```bash
   node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
   ```
6. Verify the schema landed and re-seed idempotently at any time (reads `.env.local`, never prints your keys):
   ```bash
   npm run db:check   # read-only: reports which tables/rows exist
   npm run db:seed    # idempotent: re-applies consent/settings/themes/polls via the service-role key
   ```

## Scripts

| Command | Purpose |
|---|---|
| `npm run dev` | Local dev |
| `npm run lint` | Next lint |
| `npm run typecheck` | `tsc --noEmit` |
| `npm test` | Vitest unit tests |
| `npm run build` | Production build (also the Netlify build command) |

CI (`.github/workflows/ci.yml`) gates every PR on typecheck + lint + tests + build.

## AI assist (optional, Groq)

Fully optional. With no `GROQ_API_KEY` set, every feature below degrades to manual
staff work (or a plain fallback message for residents) and no network call is made.

**Resident-facing (primary AI surface):**

- **"Ask Sauti Mtaani"** (homepage, `components/ResidentAssist.tsx` →
  `POST /api/assist/ask`): a grounded bilingual FAQ assistant for residents —
  not an open chatbot. It only answers questions about how the platform works,
  privacy/consent, wards, eligibility and NGAAF, grounded in the platform's own
  published facts (`lib/ai/resident-assist.ts`) so it cannot invent policy.
  Uses `openai/gpt-oss-20b` — Groq's fastest/cheapest model still available on
  the free/developer tier (Llama models moved to Groq's Enterprise-only tier) —
  since this is the only AI surface the general public can call, and free-tier
  rate limits matter here more than anywhere else in the app. Rate-limited per IP digest
  (`ASSIST_MAX_PER_10MIN`, default 6/10min) and shares the same
  `AI_MAX_CALLS_PER_DAY` budget as the staff features below. Never sends or
  stores ward, age band, gender, voter id or any identity field — only the
  scrubbed question text, and even that is never persisted (only a call count
  and model name are audited).

**Staff-only (`/admin`):**

- **Theme suggestions** (`/admin/review` → "Suggest themes (AI)"): `openai/gpt-oss-20b`
  classifies a response against the fixed theme taxonomy. Suggestions are advisory
  chips — nothing is tagged until a staff user saves, so `assigned_by` always stays
  a real staff user.
- **Content pre-filter** (`gpt-oss-safeguard-20b` plus a deterministic offline
  heuristic): flags possible personal details / abuse / threats for reviewers.
  Advisory only — it never changes what the public sees.
- **Briefing notes** (`openai/gpt-oss-120b`): staff-only summaries built from
  already-suppressed theme counts.

Privacy guardrails: only the response/question text (with obvious phone/email/ID patterns
scrubbed locally first) and, for theme suggestion, the theme taxonomy ever leave the
server; never voter identity, digests or registration data. A rolling daily call budget
(`AI_MAX_CALLS_PER_DAY`) is metered from `audit_log` and shared across every AI feature
above, and every AI call is audited.
Scheduled pre-filtering: `POST /api/cron/moderation` with `authorization: Bearer $CRON_SECRET`
(fails closed when the secret is unset).

**Groq-only in production:** this app also supports an optional TypeSafe/Jev
classifier (`TYPESAFE_API_KEY`) as a preferred path for staff theme suggestion
only — it is fully opt-in and already falls back to Groq automatically when
unset. To run Groq-only in production (e.g. to stay on Groq's free tier and
avoid a second AI provider), simply do not set `TYPESAFE_API_KEY` in your
Netlify environment variables; no code change is required.

## Localisation

The interface chrome and the consent notice are bilingual (English / Kiswahili) via
`lib/i18n.ts` and `lib/consent.ts`; the preference is stored in localStorage and
never sent to the server. Poll prompts/options are stored in the database and stay
in the language staff authored them — full content i18n is deliberately deferred.


## Netlify deployment (only production target)

Netlify's native Next.js support applies its OpenNext-based adapter automatically —
no adapter package, `wrangler.toml`, or worker configuration in this repo.

1. Push the repository to the chosen Git provider.
2. Connect/import the repository in Netlify (framework auto-detection picks Next.js).
3. Configure the required environment variables in Netlify (see `.env.local.example`;
   server secrets via Netlify environment variables, never `NEXT_PUBLIC_*`).
4. Deploy (`npm run build`, pinned in `netlify.toml` with Node 22).
5. Inspect Netlify build/function logs (application logs are structured single-line
   JSON via `lib/observability.ts`, with identity-shaped keys redacted).
6. Verify `/api/health`, the public voting flow and `/admin` on the deployed URL.

## Structure

- `app/` — public resident flow (landing, consent, register, polls, results, privacy, methodology, delete-data) + `/admin` staff area + `/api` routes.
- `components/` — header/footer, poll form (receipts, validation, progress, bilingual), ward combobox, charts (dynamically loaded, admin/result bundles only), AI-assist review UI.
- `lib/` — env validation, wards + ward search, i18n, validation (Zod), anti-abuse digests, Netlify trusted-IP utility (`network.ts`), submission service, resident-assist orchestration (`assist-service.ts`), poll authoring + poll-form logic, aggregates with suppression + trend bucketing, exports DTOs + streaming, audit/staff helpers, structured logging (`observability.ts`), `ai/` (Groq client, PII scrubbing, theme suggestion, moderation, summary, resident-assist, guardrails).
- `supabase/migrations/001_init.sql` — schema + RLS + views + defaults. `002_ai_assist.sql` — optional AI-assist tables (RLS on, no public policies, service-role only).
- `supabase/seed.sql` — deterministic polls A–D.
- `tests/` — vitest: duplicate matrix, suppression 9/10/11, validation, exports + streaming, wards/rate-limit, Netlify boundary, AI prompt/PII/degradation, authoring, i18n, observability redaction, trend bucketing, poll-form logic.
- `netlify.toml` — build command + Node pin (framework auto-detection handles the rest).
- `.github/workflows/ci.yml` — typecheck + lint + tests + build gate. `health.yml` — 6-hour `/api/health` check (does not guarantee free-tier availability).

## Troubleshooting

- **Supabase not configured**: public pages render from the built-in seed fallback; mutations return a clear error or offline-accept for registration preview.
- **AI assist unavailable**: confirm `GROQ_API_KEY` is set server-side and `supabase/migrations/002_ai_assist.sql` has been applied; the review page states this explicitly instead of failing silently.
- **Magic link not arriving**: check Supabase Auth → Email provider + SMTP limits; confirm redirect URL includes `/admin`.
- **Build fails on Netlify**: confirm Node 22 (see `netlify.toml` and `.nvmrc`), clear build cache and retry; check function logs for missing env vars.
- **RLS errors**: all resident writes go through service-role server routes; anon has SELECT only on live/closed polls, questions, options, consent versions and themes.
