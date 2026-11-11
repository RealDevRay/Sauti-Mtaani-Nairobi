# Sauti Mtaani Nairobi

**Production:** [sautimtaani.site](https://www.sautimtaani.site)

Resident feedback and structured polling for Nairobi County — built for the **Office of the Nairobi Woman Representative** (NGAAF Patron, Nairobi County). Residents register with consent, vote on live polls across **80+ ward slugs / 17 constituencies**, and view privacy-safe aggregates. Authorized staff review open text, tag themes, export briefings, and run optional AI-assisted workflows — without exposing voter identity on the public surface.

> Participation does not affect eligibility for bursaries, NGAAF programmes, government assistance, or public benefits.

---

## Engineering snapshot

This is a **full-stack civic platform**, not a marketing site: authenticated staff tooling, server-authoritative voting, Postgres RLS, and abuse controls designed for adversarial traffic on a public URL.

| Area | What we shipped |
|------|-----------------|
| **Runtime** | Next.js 14 App Router (RSC where it helps), Node 22, deployed on **Vercel** with scheduled cron (`vercel.json`) |
| **Data** | Supabase (Postgres, Auth magic links, RLS); all resident **mutations** via service-role API routes + Zod |
| **Identity** | HttpOnly `smn_voter` cookie — clients never send or store authoritative voter UUIDs in `localStorage` |
| **Abuse** | Salted IP/browser digests (no raw IP persisted), duplicate policy matrix, `security_events` audit trail, **atomic** per-lane rate limits (`reserve_rate_limit` RPC + advisory locks, migration `012`) |
| **AI (optional)** | Groq for resident FAQ, results explainer, staff theme hints, moderation pre-filter; PII scrubbing before egress; **atomic** daily budget holds (`reserve_ai_budget`); TypeSafe/Jev optional for theme classification |
| **Privacy** | Aggregate suppression at API boundary, append-only `audit_log`, deletion-request workflow, structured logs with identity-key redaction |
| **Quality** | **205+** Vitest tests; GitHub Actions CI (typecheck, lint, test, build) |

Deeper rationale: [`DECISIONS.md`](DECISIONS.md) · [`SECURITY.md`](SECURITY.md) · [`PRIVACY.md`](PRIVACY.md)

---

## Architecture

```mermaid
flowchart LR
  subgraph public [Public browser]
    R[Resident UI]
  end
  subgraph vercel [Vercel]
    API[App Router + Route Handlers]
    CRON[Cron moderation]
  end
  subgraph supabase [Supabase]
    PG[(Postgres + RLS)]
    AUTH[Auth staff magic link]
  end
  subgraph external [Optional]
    GROQ[Groq API]
  end
  R --> API
  API --> PG
  API --> GROQ
  CRON --> API
  AUTH --> API
```

**Trust boundary:** the browser is untrusted. Poll state, rate limits, voter validity, duplicate decisions, and aggregates are enforced in `lib/submission.ts`, `lib/rate-limit.ts`, and admin route handlers — not in client state.

**Read path:** Supabase client reads use `cache: "no-store"` (see `DECISIONS.md`) so live tallies and newly published polls are never stuck behind Next.js Data Cache.

---

## Repository map

| Path | Role |
|------|------|
| `app/` | Public flow (consent → register → polls → results) + `/admin` staff app + `/api` |
| `lib/submission.ts` | Atomic poll submission, digests, duplicate logic |
| `lib/rate-limit.ts` | Lane config + RPC wrappers (`submission`, `assist`, `register`, …) |
| `lib/assist-service.ts` | Resident “Ask” orchestration (rate limit + budget + audit) |
| `lib/aggregates.ts` | Public/staff aggregates with cell suppression |
| `lib/ai/` | Groq client, moderation, guardrails, resident-assist prompts |
| `supabase/migrations/` | Versioned schema (001–012), RLS, rate-limit RPCs |
| `tests/` | Vitest — privacy, anti-abuse, i18n, AI prompts, exports, routing |
| `vercel.json` | Production cron schedule |

Design specs (tracked): [`docs/designs/`](docs/designs/) · EGM workflow: [`AGENTS.md`](AGENTS.md)

---

## Quick start

```bash
cp .env.local.example .env.local   # Supabase URLs/keys + salts (≥16 chars each)
npm install
npm run dev                          # http://localhost:3000
```

### Supabase

1. Create a project at [supabase.com](https://supabase.com).
2. In the SQL editor, run migrations **in numeric order** under `supabase/migrations/` (`001_init.sql` through `012_atomic_rate_limit.sql`), then `supabase/seed.sql`.
3. Enable **Email** auth (magic links) for staff.
4. Bootstrap first admin (SQL editor, service role):

   ```sql
   insert into staff_allowlist(email, role) values ('you@example.com', 'admin');
   ```

   Sign in at `/admin`; profile row provisions on first login.

5. Generate salts (never commit real values):

   ```bash
   node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
   ```

6. Verify / re-seed:

   ```bash
   npm run db:check
   npm run db:seed
   ```

**Unconfigured backend:** public poll listing can fall back to built-in seed data for demos; writes require Supabase + salts.

---

## Scripts & CI

| Command | Purpose |
|---------|---------|
| `npm run dev` | Local development |
| `npm run build` | Production build |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run lint` | ESLint (Next.js) |
| `npm test` | Vitest (`vitest run`) |
| `npm run db:check` | Read-only schema/row sanity check |
| `npm run db:seed` | Idempotent consent/settings/themes/polls seed |

CI: [`.github/workflows/ci.yml`](.github/workflows/ci.yml) on every push/PR to `main`. Scheduled health probe: [`health.yml`](.github/workflows/health.yml).

---

## Environment

See [`.env.local.example`](.env.local.example). Server-only (never `NEXT_PUBLIC_*`):

- `SUPABASE_SERVICE_ROLE_KEY`, `IP_HASH_SALT`, `FINGERPRINT_HASH_SALT`, `CRON_SECRET`
- Optional: `GROQ_API_KEY`, `TYPESAFE_API_KEY`, `AI_MAX_CALLS_PER_DAY`, `ANTI_ABUSE_MAX_PER_HOUR`, `ASSIST_MAX_PER_10MIN`

---

## Deployment (Vercel)

1. Import the Git repository in Vercel (Next.js auto-detected).
2. Set environment variables for **Production** (match `.env.local.example`; redeploy after changes).
3. Apply all Supabase migrations on the **same** project the env vars point to.
4. Smoke-test: `/api/health`, consent → register → vote, `/admin` magic link, one assist question.

Cron: Vercel invokes `POST /api/cron/moderation` daily when `CRON_SECRET` is set (fails closed if unset).

---

## AI features (optional)

Without `GROQ_API_KEY`, resident assist uses **offline FAQ** answers; staff AI chips degrade to manual tagging — no outbound LLM calls.

| Surface | Audience | Notes |
|---------|----------|--------|
| Ask Sauti Mtaani | Residents | Grounded bilingual FAQ; rate-limited; no question text in DB |
| Results explainer | Residents | Aggregates-only prompt; fallback copy without API |
| Theme suggestions | Staff | Taxonomy-constrained JSON; Jev or Groq |
| Moderation pre-filter | Staff + cron | Heuristic ∪ model; advisory only |
| Briefing / combined report | Staff | Suppressed counts only |

Metering: shared daily budget with in-flight **holds** for public paid paths; staff routes may fail open if the meter is unreadable (see `SECURITY.md`).

---

## Localization & accessibility

UI chrome and consent copy: English / Kiswahili (`lib/i18n.ts`, cookie + `localStorage` sync). Poll body text remains as staff authored in the database. Recent work: skip link, keyboard roving on rating controls, tab scroll affordances (see project history).

---

## Troubleshooting

| Symptom | Likely cause |
|---------|----------------|
| Votes return 503 after deploy | Migration `012` not applied → `reserve_rate_limit` missing |
| Stale poll list / 404 on results | Supabase reads cached — ensure `lib/supabase-server.ts` `no-store` path is used |
| AI assist always unavailable | Missing `GROQ_API_KEY`, budget exhausted, or Supabase unreachable on public path |
| Admin 403 | Email not on `staff_allowlist` |
| Magic link missing | Supabase Auth email + redirect URL includes `/admin` |

---

## License & context

Built as production software for constituent engagement in Nairobi. For contributor onboarding and internal security backlog, see [`TODO.md`](TODO.md) (operational detail, not a public roadmap promise).

**GitHub profile copy** (About + Releases): [`docs/github-about-and-releases.md`](docs/github-about-and-releases.md)
