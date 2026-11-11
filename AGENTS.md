# Agent instructions — Sauti Mtaani Nairobi

EGM artifact directory: `.dev/docs`

Installed EGM plugin root (local Cursor):

```text
C:\Users\WEBDEV\.cursor\plugins\local\egm
```

Before running any EGM skill (`egm-brainstorm`, `egm-draft`, `egm-review`, `egm-drift-report`, etc.), set `EGM_ROOT` to that path and read `EGM_ROOT/docs/cursor.md`. Pick the skill from Cursor’s plugin slash menu when available.

## Product context

- **What it is:** Next.js 14 resident feedback and polling platform for Nairobi (Hon. Esther Passaris / NGAAF office).
- **Stack:** Next.js App Router, Supabase (Postgres, auth, RLS), Vercel (`vercel.json` cron), TypeSafe AI for resident assist endpoints.
- **Deploy:** Production at `https://www.sautimtaani.site`; env vars live in Vercel, not in git.

## Authoritative docs (read before design reviews)

| Path | Use |
| --- | --- |
| `DECISIONS.md` | Architecture and caching decisions (Supabase `no-store`, etc.) |
| `SECURITY.md`, `PRIVACY.md` | Security, privacy, voter integrity |
| `README.md` | Setup, Supabase migrations, scripts |
| `supabase/migrations/`, `supabase/seed.sql` | Schema and seed data |
| `TODO.md` | Security / roadmap backlog (internal detail — not all items are public-facing) |
| `design.md`, `new-features.md`, `ui-modernization-plan.md` | Legacy planning; prefer new specs under `docs/designs/` |

## EGM design workflow for this repo

1. Scratch work → `.dev/docs/` (gitignored).
2. Approved specifications → `docs/designs/` (tracked); update `docs/designs/SITEMAP.md`.
3. After implementation, run `egm-drift-report` on `docs/designs/` to compare docs to code.

## Constraints agents must respect

- Do not commit secrets (`.env.local`, service role keys).
- Do not add `Co-authored-by: Cursor <cursoragent@cursor.com>` or other bot co-authors on git commits.
- Voting data and poll results live in **Supabase** — design changes must preserve RLS and existing voter privacy guarantees.
