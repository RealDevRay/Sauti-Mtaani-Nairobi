# Sauti Mtaani Nairobi

### Civic participation, resident feedback, and privacy-conscious reporting

[Live platform](https://www.sautimtaani.site/) · [Architecture decisions](DECISIONS.md) · [Security](SECURITY.md) · [Privacy](PRIVACY.md)

[![CI](https://github.com/RealDevRay/Sauti-Mtaani-Nairobi/actions/workflows/ci.yml/badge.svg)](https://github.com/RealDevRay/Sauti-Mtaani-Nairobi/actions/workflows/ci.yml)

Sauti Mtaani Nairobi is a full-stack resident engagement platform developed for the Office of the Nairobi Woman Representative (NGAAF Patron, Nairobi County). It brings ward-level feedback, structured polling, privacy-aware live results, and authorized staff review into a single application.

Residents can register with consent, participate in polls covering 80+ ward slugs across Nairobi's 17 constituencies, and view aggregated results. Authorized staff can review qualitative feedback, classify themes, prepare briefings, and use optional AI-assisted tools within defined privacy and oversight boundaries.

The engineering emphasis is on server-authoritative submissions, data protection, abuse resistance, accessibility, and maintainable operational workflows, rather than simply a public-facing survey interface.

> **Participation is voluntary.** It does not influence eligibility for bursaries, NGAAF programmes, government assistance, public services, or other benefits. Results reflect a self-selected online participant group; they are not a scientific or representative opinion poll.

Engineering and development: Raymond (DevRay) Klanderman · [@RealDevRay](https://github.com/RealDevRay) (repository account) · [@rayklanderman](https://github.com/rayklanderman) (primary GitHub profile) · [Portfolio](https://rayklanderman.is-a.dev/)

---

## What the platform delivers

| For residents | For authorized staff |
| --- | --- |
| Consent-led registration and ward-aware participation | Protected staff sign-in with allowlisted accounts |
| Live polls and privacy-safe aggregate results | Poll management, response review, and theme tagging |
| English and Kiswahili interface support | Moderation and briefing/export workflows |
| Optional grounded help through Ask Sauti Mtaani | Optional AI-assisted theme suggestions and summaries |
| A way to request data deletion | Audit records and access-controlled administration |

### Engineering highlights

- **Full-stack delivery:** Next.js 14 App Router, TypeScript, Node.js 22, Vercel, Supabase PostgreSQL, authentication, and API route handlers.
- **Submission integrity:** Server-side validation using Zod, explicit duplicate policies, and atomic rate-limiting controls backed by PostgreSQL RPCs.
- **Privacy by design:** HttpOnly voter cookies, salted request digests, aggregate suppression, RLS, PII scrubbing before optional AI calls, and a deletion-request workflow.
- **Responsible AI integration:** Grounded bilingual FAQ, aggregate-based result explanations, staff-only theme suggestions, and advisory moderation with human review.
- **Engineering quality:** A repository-documented suite of 205+ Vitest tests, with GitHub Actions workflows for type checking, linting, tests, builds, and scheduled health checks.

---

## Architecture

```mermaid
flowchart LR
    R[Resident browser] --> APP["Next.js App Router / route handlers"]
    S[Authorized staff] --> APP
    APP --> DB[("Supabase PostgreSQL / RLS + RPCs")]
    AUTH["Supabase Auth / magic links"] --> APP
    CRON[Vercel scheduled job] --> APP
    APP -. Optional, redacted requests .-> AI[Groq / optional AI services]
```

The browser is an untrusted boundary. Identity checks, poll validity, submission rules, rate limits, duplicate handling, and aggregate publication constraints are enforced by server code and database policies, not by client-side state.

The application uses:

- Next.js route handlers for resident and administrative operations.
- Supabase PostgreSQL for data persistence, row-level security, and atomic database functions.
- Supabase Auth with email magic links for authorized staff.
- HttpOnly `smn_voter` cookie to avoid exposing authoritative voter UUIDs through browser `localStorage`.
- Vercel for deployment and scheduled moderation-related operations.
- Optional Groq and TypeSafe/Jev integrations for bounded AI-assisted workflows.

Live Supabase reads use the documented `cache: "no-store"` path to reduce stale poll listings and tallies. See [DECISIONS.md](DECISIONS.md) for the rationale and implementation details.

### Security and trust boundaries

| Control | Implementation |
| --- | --- |
| Resident submissions | Server-side validation and authoritative duplicate checks (`lib/submission.ts`) |
| Rate limiting | Per-lane RPC reservation using `reserve_rate_limit` and PostgreSQL advisory locks (migration `012`) |
| Staff permissions | Magic-link authentication, allowlisting, protected routes, and database RLS |
| Voter identifiers | HttpOnly `smn_voter` cookie rather than client-managed authoritative UUIDs |
| Abuse signals | Salted IP/browser digests, `security_events`, and structured redacted logging |
| Public results | Aggregate suppression enforced before release through the API |
| Auditing | Append-only `audit_log` and documented deletion-request process |
| Optional AI | PII scrubbing, constrained prompts, usage controls, and advisory moderation with human oversight, not autonomous decisions |

These are documented design and implementation controls, not a claim that any public system is immune to misuse. See [SECURITY.md](SECURITY.md) and [PRIVACY.md](PRIVACY.md).

---

## Product workflows

### Resident participation

1. Read the consent notice and register with ward and basic demographic selections.
2. Participate in an available poll; submission checks run on the server.
3. View privacy-safe aggregate results, subject to suppression rules.
4. Request deletion through the platform's documented process when appropriate.

### Staff operations

Authorized staff can sign in at `/admin`, manage polling content, review submitted text, classify themes, and prepare briefings. Administrative actions remain subject to authentication and access-control checks.

### AI-assisted workflows (optional)

| Capability | Audience | Boundary |
| --- | --- | --- |
| Ask Sauti Mtaani | Residents | Bilingual, grounded FAQ with rate limiting; offline fallback where configured |
| Results explainer | Residents | Uses suppressed aggregates rather than individual submissions |
| Theme suggestions | Staff | Constrained classifications; staff decide whether to accept them |
| Moderation pre-filter | Staff / scheduled process | Heuristic and model signals are advisory |
| Briefing assistance | Staff | Structured summaries based on permitted aggregate information |

Without `GROQ_API_KEY`, resident help can fall back to offline FAQ content, while staff can continue manual tagging. AI outputs are assistance, not authoritative decisions. Shared budget metering uses reservation controls; route-specific failure behavior is documented in [SECURITY.md](SECURITY.md) and should be reviewed before production configuration changes.

---

## Repository guide

| Location | Responsibility |
| --- | --- |
| `app/` | Public consent, registration, polling, results, `/admin`, and API routes |
| `lib/submission.ts` | Submission rules, digests, and duplicate handling |
| `lib/rate-limit.ts` | Rate-limit lanes and database RPC wrappers |
| `lib/assist-service.ts` | Resident assistance orchestration, budgeting, and auditing |
| `lib/aggregates.ts` | Public/staff aggregate computation and suppression |
| `lib/ai/` | AI client, prompts, moderation, and guardrails |
| `supabase/migrations/` | Versioned SQL schema, RLS, and rate-limit functions (`001`–`012`) |
| `tests/` | Vitest coverage for privacy, abuse controls, i18n, prompts, exports, and routing |
| `.github/workflows/` | CI and scheduled health-check workflows |
| `docs/designs/` | Tracked design material |
| `vercel.json` | Scheduled production tasks |

Additional engineering references: [DECISIONS.md](DECISIONS.md) · [SECURITY.md](SECURITY.md) · [PRIVACY.md](PRIVACY.md) · [AGENTS.md](AGENTS.md).

---

## Local development

### Prerequisites

- Node.js 22.x and npm
- A Supabase project for working registration, submissions, and staff access
- Environment configuration based on [`.env.local.example`](.env.local.example)

### 1. Install and start

```bash
git clone https://github.com/RealDevRay/Sauti-Mtaani-Nairobi.git
cd Sauti-Mtaani-Nairobi
npm install
cp .env.local.example .env.local
npm run dev
```

Open `http://localhost:3000`. Configure `.env.local` before testing database-backed workflows. Without a configured backend, the public poll list can use seed/demo content; writes require Supabase and the relevant secrets.

### 2. Configure Supabase

1. Create a project at [supabase.com](https://supabase.com/).
2. Apply the SQL files in `supabase/migrations/` in numeric order (`001_init.sql` through `012_atomic_rate_limit.sql`).
3. Apply `supabase/seed.sql` as documented, or use the seed script where appropriate for your environment.
4. Enable email magic-link authentication and configure the authorized redirect URLs for `/admin`.
5. Add an initial staff administrator through the Supabase SQL editor:

```sql
insert into staff_allowlist (email, role)
values ('you@example.com', 'admin');
```

6. Create unique random secrets for the hash-salt variables, using a secure generator. For example:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

7. Confirm database configuration:

```bash
npm run db:check
npm run db:check-national
npm run db:seed
```

The example address and generated value are placeholders. Do not commit real account details, service-role credentials, salts, or tokens.

### Development and validation

| Command | Use |
| --- | --- |
| `npm run dev` | Run the local development server |
| `npm run typecheck` | TypeScript validation (`tsc --noEmit`) |
| `npm run lint` | Next.js / ESLint checks |
| `npm test` | Run the Vitest suite |
| `npm run build` | Build for production |
| `npm run db:check` | Database schema and connectivity checks |
| `npm run db:check-national` | Women Reps migrations 013/014, RPCs, and national vote capture |
| `npm run db:seed` | Seed application data |

CI is configured in [`.github/workflows/ci.yml`](.github/workflows/ci.yml) for pushes and pull requests to `main`. A separate [health-check workflow](.github/workflows/health.yml) documents scheduled checks. Validate the latest test count and workflow status against the current commit.

---

## Deployment and operations

The project is designed for deployment on Vercel with Supabase as its data and authentication layer.

1. Import the repository into Vercel and allow Next.js detection.
2. Add the environment variables described in [`.env.local.example`](.env.local.example) to the correct deployment environment.
3. Apply the matching Supabase migrations to the database referenced by those variables.
4. Validate `/api/health`, the consent-to-vote flow, live results, staff magic-link login, and optional resident assistance.
5. Configure and verify scheduled routes and their authorization requirements.

**Sensitive server-only configuration** includes `SUPABASE_SERVICE_ROLE_KEY`, `IP_HASH_SALT`, `FINGERPRINT_HASH_SALT`, and `CRON_SECRET`. Optional settings include `GROQ_API_KEY`, `TYPESAFE_API_KEY`, and AI/abuse-control limits. Never expose server-only values through `NEXT_PUBLIC_*` variables or commit `.env.local`.

The Vercel schedule is defined in [`vercel.json`](vercel.json), including the moderation cron route. The route requires the corresponding server-side secret as documented in the repository.

### Common troubleshooting

| Symptom | Check |
| --- | --- |
| Voting requests return `503` after deployment | Confirm migration `012` and the `reserve_rate_limit` RPC were applied |
| Poll list or results appear stale | Confirm the no-store Supabase read path in `lib/supabase-server.ts` |
| Resident AI assistance is unavailable | Check optional API configuration, budget limits, and backend connectivity |
| Admin receives `403` | Verify the email is present in `staff_allowlist` |
| Staff magic link fails | Check Supabase email settings and the `/admin` redirect URL |

---

## Accessibility, localization, and responsible interpretation

The platform supports English and Kiswahili for the interface and consent-related copy. Poll text remains staff-authored. Accessibility measures include a skip link, keyboard interaction support for rating controls, and interface affordances for navigating horizontally scrollable tabs.

Public aggregate displays apply privacy thresholds, and results should not be presented as representative of all Nairobi residents. Participation is voluntary and separate from eligibility for public services or benefits.

---

## Project context and maintainership

Sauti Mtaani Nairobi was developed for constituent engagement in Nairobi, with a focus on building a usable resident experience while keeping sensitive operations under server-side and staff control.

Developer: Raymond (DevRay) Klanderman  
Repository: [RealDevRay/Sauti-Mtaani-Nairobi](https://github.com/RealDevRay/Sauti-Mtaani-Nairobi)  
Primary GitHub: [rayklanderman](https://github.com/rayklanderman)  
Portfolio: [rayklanderman.is-a.dev](https://rayklanderman.is-a.dev/)

See [TODO.md](TODO.md) for tracked operational work and [`docs/github-about-and-releases.md`](docs/github-about-and-releases.md) for repository presentation materials.

**License:** [MIT](LICENSE) — see [LICENSE](LICENSE) for terms. Third-party dependencies retain their own licenses.
