# GitHub repository metadata

Copy-paste for **Settings → General → About** and **Releases**.

---

## About (repository sidebar)

**Description** (short):

```text
Next.js + Supabase resident polling & feedback for Nairobi County — RLS, atomic rate limits, staff review queue, optional Groq assist. Production: sautimtaani.site
```

**Website:**

```text
https://www.sautimtaani.site
```

**License:** MIT (set in GitHub **Settings → General** if the license picker is available, or rely on root `LICENSE`).

**Topics** (suggested — pick what fits GitHub’s topic UI):

```text
nextjs
typescript
supabase
postgresql
row-level-security
civic-tech
vercel
vitest
zod
groq
accessibility
privacy
kenya
```

---

## Release: `v1.0.0` — Production civic platform

Use this as the **release title** and **body** when you tag the current `main` line (adjust date/commit if needed).

**Title:**

```text
v1.0.0 — Sauti Mtaani Nairobi (production)
```

**Body:**

```markdown
## Summary

First production release of **Sauti Mtaani Nairobi** — ward-level resident feedback and live polling for the Office of the Nairobi Woman Representative, with staff review, aggregate reporting, and optional AI assist.

Live: https://www.sautimtaani.site

## Engineering highlights

- **Next.js 14** App Router on **Vercel** (Node 22), **Supabase** Postgres with **RLS** and service-role mutation layer
- **Server-authoritative voting**: HttpOnly voter cookies, Zod `.strict()` request bodies, salted IP/browser digests (no raw IP at rest)
- **Atomic abuse controls**: `reserve_rate_limit` / `reserve_ai_budget` Postgres RPCs (migration 012), per-lane limits, `Retry-After` on 429s
- **Privacy-by-design**: aggregate suppression, append-only audit log, deletion-request workflow, structured logs with PII-shaped key redaction
- **Optional AI** (Groq + optional TypeSafe/Jev): PII scrub before egress, daily budget holds on public paths, advisory-only staff suggestions
- **205+ Vitest tests**; GitHub Actions CI (typecheck, lint, test, build)

## Ops checklist (already done for production)

- [ ] Supabase migrations `001`–`012` applied
- [ ] Vercel env vars set (salts, service role, cron secret; Groq optional)
- [ ] Staff allowlist populated (`staff_allowlist`)
- [ ] Smoke: consent → register → vote → results; `/admin` login; `/api/health`

## Documentation

- Architecture & trade-offs: `DECISIONS.md`
- Threat model: `SECURITY.md`
- Resident privacy: `PRIVACY.md`

## Known limitations (honest)

Duplicate mitigation is **best-effort** on shared networks/devices — documented in `SECURITY.md`. Not a replacement for IEBC election systems; structured constituent feedback with staff oversight.
```

---

## Release: `v1.0.1` — Security & platform hardening (optional patch note)

Use if you want a release that highlights the recent hardening tranche without re-branding as 2.0.

**Title:**

```text
v1.0.1 — Cookie-bound identity, atomic rate limits, a11y
```

**Body:**

```markdown
## Security & identity

- Voter identity bound to **HttpOnly cookies** only; submission bodies no longer accept client-supplied voter UUIDs
- Revoked anon access to aggregate SQL views (migration 011)

## Abuse & AI metering

- Replaced count-then-insert rate limiting with **advisory-lock reservations** (migration 012)
- Separate lanes: submission, registration, deletion, assist, explain
- Public AI paths: atomic budget **hold / release**; fail closed when metering unavailable

## Resident UX / a11y

- Bilingual skip link, document `lang` sync, keyboard navigation on star/emoji controls, FAB clearance spacing

## Deploy notes

Requires Supabase migration **012** before traffic hits new app code — otherwise rate-limited routes may return 503.
```
