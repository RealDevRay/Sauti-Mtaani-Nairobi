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
2. In the SQL editor, run `supabase/migrations/001_init.sql`, then `supabase/seed.sql`.
3. Enable **Email** auth provider (magic links). No SMS needed.
4. Create your first staff row manually (service-role / SQL editor):
   ```sql
   insert into staff_profiles(user_id, role) values ('<auth-user-uuid>', 'admin');
   ```
5. Set env vars (see `.env.local.example`). `IP_HASH_SALT` and `FINGERPRINT_HASH_SALT` must each be ≥16 random chars:
   ```bash
   node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
   ```

## Scripts

| Command | Purpose |
|---|---|
| `npm run dev` | Local dev |
| `npm run lint` | Next lint |
| `npm run typecheck` | `tsc --noEmit` |
| `npm test` | Vitest unit tests |
| `npm run build` | Production build (also the Netlify build command) |

## Netlify deployment (only production target)

Netlify's native Next.js support applies its OpenNext-based adapter automatically —
no adapter package, `wrangler.toml`, or worker configuration in this repo.

1. Push the repository to the chosen Git provider.
2. Connect/import the repository in Netlify (framework auto-detection picks Next.js).
3. Configure the required environment variables in Netlify (see `.env.local.example`;
   server secrets via Netlify environment variables, never `NEXT_PUBLIC_*`).
4. Deploy (`npm run build`, pinned in `netlify.toml` with Node 22).
5. Inspect Netlify build/function logs.
6. Verify `/api/health`, the public voting flow and `/admin` on the deployed URL.

## Structure

- `app/` — public resident flow (landing, consent, register, polls, results, privacy, methodology, delete-data) + `/admin` staff area + `/api` routes.
- `components/` — header/footer, poll form (receipts, validation), charts (admin/result bundles only, dynamically loaded).
- `lib/` — env validation, wards, validation (Zod), anti-abuse digests, Netlify trusted-IP utility (`network.ts`), submission service, aggregates with suppression, exports DTOs, audit/staff helpers.
- `supabase/migrations/001_init.sql` — schema + RLS + views + defaults.
- `supabase/seed.sql` — deterministic polls A–D.
- `tests/` — vitest: duplicate matrix, suppression 9/10/11, validation, exports, wards/rate-limit, Netlify boundary.
- `netlify.toml` — build command + Node pin (framework auto-detection handles the rest).
- `.github/workflows/health.yml` — 6-hour `/api/health` check (does not guarantee free-tier availability).

## Troubleshooting

- **Supabase not configured**: public pages render from the built-in seed fallback; mutations return a clear error or offline-accept for registration preview.
- **Magic link not arriving**: check Supabase Auth → Email provider + SMTP limits; confirm redirect URL includes `/admin`.
- **Build fails on Netlify**: confirm Node 22 (see `netlify.toml` and `.nvmrc`), clear build cache and retry; check function logs for missing env vars.
- **RLS errors**: all resident writes go through service-role server routes; anon has SELECT only on live/closed polls, questions, options, consent versions and themes.
