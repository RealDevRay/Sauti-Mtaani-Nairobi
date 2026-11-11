# Sauti Mtaani Remediation TODO

This checklist turns the November 2026 security, accessibility, application, and CI/CD audit into controlled implementation work.

## Progress snapshot (2026-11-11)

| Area | Status |
| --- | --- |
| **Phase 1 identity** | **Shipped in code:** votes & deletions use HttpOnly cookie only; no `voterUuid` in public submission body; `/api/voter/status` for poll gating; register no longer echoes UUID or uses body ID. **Still open:** dedicated voter-cookie unit tests, full route regression suite, preview deploy. |
| **Phase 2 aggregate views** | Migration `011_revoke_public_aggregate_views.sql` added — **apply in Supabase SQL editor** before treating as done. |
| **Phase 6 UI/a11y** | `lang` cookie + `<html lang>`; bilingual skip link; star/emoji arrow keys; tab scroll affordance; extra main padding for WhatsApp FAB. **Still open:** formal contrast audit, staff touch targets, Axe. |
| **Phase 7 Vercel-only** | `netlify.toml` removed locally (uncommitted); README/DECISIONS Netlify sweep still open. |
| **Phase 9 contributors** | Git rewrite done; collaborators: **RealDevRay** and **rayklanderman** only. |

Deploy **required** for cookie-only voting and UI fixes. Apply migration **011** separately on Supabase.

## Objectives

- Close authorization and privacy weaknesses without locking out existing residents.
- Preserve registration, voting, deletion-request, results, and staff workflows.
- Improve accessibility without changing the established visual identity unnecessarily.
- Make Vercel the single documented production target.
- Add automated checks before changing high-risk production behavior.

## Non-negotiable safety rules

- [ ] Create a short-lived branch for each phase; do not combine all fixes into one deployment.
- [ ] Do not rewrite or delete production data while implementing application fixes.
- [ ] Add regression tests before or alongside every authentication, identity, and database-access change.
- [ ] Apply database changes through new migrations; never edit an already-applied migration as the production fix.
- [ ] Test migrations against a local or staging Supabase project before production.
- [ ] Back up the production database and record rollback instructions before applying security migrations.
- [ ] Deploy high-risk changes to a Vercel preview environment first.
- [ ] Verify English and Kiswahili user paths on mobile and desktop before promoting a preview.
- [ ] Keep error responses generic; send actionable diagnostic details only to server logs.
- [ ] Do not claim a phase complete until its acceptance criteria and validation commands pass.

## Required baseline before implementation

- [ ] Use Node.js 22 as specified by `.nvmrc` and `package.json`; do not validate releases with Node 26.
- [ ] Run a clean dependency installation:

  ```sh
  npm ci --no-audit --no-fund
  ```

- [ ] Record a passing baseline:

  ```sh
  npm run typecheck
  npm run lint
  npm test
  npm run build
  ```

- [ ] Smoke-test the current production paths before changing them:
  - [ ] Home page loads.
  - [ ] Registration succeeds.
  - [ ] A registered resident can submit an eligible poll once.
  - [ ] Duplicate submissions are rejected correctly.
  - [ ] Results render with privacy suppression intact.
  - [ ] A deletion request can be created.
  - [ ] Staff login and authorized staff mutations work.
  - [ ] `/api/health` returns a successful response.
- [ ] Confirm `main`, `origin/main`, and the deployed production commit are understood before release work.

---

# Phase 1 — Protect voter identity

This is the highest-priority security phase. Implement it independently from visual and CI changes.

## 1.1 Define and test the voter-cookie contract

- [ ] Create a shared server-only helper for reading and validating the `smn_voter` cookie.
- [ ] Validate that the cookie contains a syntactically valid UUID.
- [ ] Confirm the UUID references an existing voter when the operation requires an existing voter.
- [ ] Configure the cookie with:
  - [ ] `HttpOnly`
  - [ ] `Secure` in production
  - [ ] `SameSite=Lax` or stricter
  - [ ] `Path=/`
  - [ ] A documented expiration policy
- [ ] Do not expose the voter UUID to client JavaScript unless a separately justified display requirement exists.
- [ ] Add unit tests for missing, malformed, expired, and valid voter cookies.

## 1.2 Secure registration

Files to review include `app/api/register/route.ts` and the registration client.

- [ ] Stop treating a body-supplied `voterUuid` as proof of identity.
- [ ] Have the server create or resolve voter identity and set the HttpOnly cookie.
- [ ] Separate new registration from permitted profile updates so a client cannot overwrite another voter by supplying an ID.
- [ ] Decide how an existing legitimate cookie is handled when a resident registers again.
- [ ] Validate all registration fields with bounded schemas and reject unknown or oversized input where appropriate.
- [ ] Preserve ward, age-band, gender, language, and consent behavior.

### Registration regression tests

- [ ] A new browser can register and receives a valid cookie.
- [ ] Registration works without a body `voterUuid`.
- [ ] A supplied UUID belonging to another voter is ignored or rejected.
- [ ] Re-registering with a legitimate cookie follows the documented update/duplicate policy.
- [ ] Malformed and oversized payloads return safe 4xx errors.
- [ ] Registration remains usable in English and Kiswahili.

## 1.3 Secure poll submission

Files to review include `app/api/submissions/route.ts` and `lib/submission.ts`.

- [ ] Derive voter identity exclusively from the validated voter cookie.
- [ ] Remove `voterUuid` from the public submission schema and client payload.
- [ ] Reject submission when the cookie is missing, malformed, or references no voter.
- [ ] Preserve server-side validation of poll status, question membership, answer types, and duplicate votes.
- [ ] Enforce `allow_other` before accepting `otherText`.
- [ ] Validate poll IDs consistently as UUIDs.
- [ ] Keep database uniqueness constraints as the final duplicate-vote defense.

### Submission regression tests

- [ ] A registered voter can submit an eligible poll.
- [ ] An unregistered browser cannot submit by copying a voter UUID into the body.
- [ ] Browser A cannot vote as Browser B by supplying Browser B's UUID.
- [ ] Duplicate votes still fail predictably.
- [ ] Closed and ineligible polls reject submissions.
- [ ] Invalid question IDs and option IDs reject the entire submission safely.
- [ ] `otherText` is rejected when the question does not permit it.
- [ ] Successful submissions still appear in privacy-safe aggregate results.

## 1.4 Secure deletion requests

File to review: `app/api/deletion-requests/route.ts`.

- [ ] Derive the deletion subject from the validated voter cookie.
- [ ] Remove arbitrary voter UUIDs from the public request schema.
- [ ] Make repeat requests idempotent or return a safe existing-request response.
- [ ] Add a reasonable rate limit.
- [ ] Log the event without logging raw identity, request bodies, or unnecessary personal information.

### Deletion regression tests

- [ ] A registered voter can request deletion of their own data.
- [ ] A browser cannot request deletion for a body-supplied UUID.
- [ ] Missing or invalid cookies are rejected safely.
- [ ] Repeated requests do not create an unbounded number of records.
- [ ] The existing staff deletion-management workflow remains functional.

## Phase 1 acceptance criteria

- [ ] No public registration, submission, or deletion endpoint uses a body UUID as authorization.
- [ ] All new identity-bound tests pass.
- [ ] Existing poll-integrity tests pass.
- [ ] A Vercel preview passes the complete resident journey.
- [ ] Production monitoring shows no unexpected increase in 401, 403, or 5xx responses after deployment.

### Phase 1 rollback

- [ ] Keep the previous Vercel deployment available for immediate rollback.
- [ ] Do not reintroduce body UUID authorization as an emergency workaround.
- [ ] If cookie migration breaks legitimate traffic, roll back the deployment and implement an explicit, short-lived, signed migration token rather than trusting a raw UUID.

---

# Phase 2 — Protect aggregate data in Supabase

## 2.1 Verify production grants first

- [ ] Inspect production privileges for:
  - [ ] `public.v_poll_accepted_counts`
  - [ ] `public.v_choice_counts`
  - [ ] `public.v_rating_counts`
- [ ] Test whether the Supabase anonymous key can query each view directly.
- [ ] Record the result without copying resident data into tickets or logs.

## 2.2 Add a new least-privilege migration

- [ ] Add a new migration that explicitly revokes direct view access from public API roles:

  ```sql
  revoke all on public.v_poll_accepted_counts from anon, authenticated;
  revoke all on public.v_choice_counts from anon, authenticated;
  revoke all on public.v_rating_counts from anon, authenticated;
  ```

- [ ] Grant only the minimum access required by a dedicated server-side role or protected database function.
- [ ] Verify that application result routes still work through their intended server-side path.
- [ ] Keep small-cell suppression in the application layer; database revocation is defense in depth, not a replacement.

## Phase 2 acceptance criteria

- [ ] Anonymous and normal authenticated Supabase clients cannot query exact-count views directly.
- [ ] Public result pages still load.
- [ ] Small-cell suppression still applies.
- [ ] Staff reports retain only their authorized level of detail.
- [ ] Migration rollback SQL is documented and tested in staging.

---

# Phase 3 — Make abuse controls atomic

## 3.1 Submission rate limiting

- [ ] Replace count-then-insert rate limiting with an atomic database reservation function or transaction.
- [ ] Define separate limits for submission, registration, deletion, reports, and AI endpoints.
- [ ] Reduce the permissive submission default after testing legitimate traffic patterns.
- [ ] Continue using salted network digests rather than storing raw IP addresses.
- [ ] Return `429` with a safe `Retry-After` value.
- [ ] Add concurrency tests proving simultaneous requests cannot all bypass the limit.

## 3.2 AI budget and public AI limits

- [ ] Atomically reserve budget before making a paid provider request.
- [ ] Fail closed for paid public calls if budget metering is unavailable.
- [ ] Replace process-local public limiters with a shared durable store suitable for serverless instances.
- [ ] Add timeouts and cancellation handling around provider calls.
- [ ] Ensure failed provider calls reconcile or release reservations according to a documented policy.
- [ ] Test simultaneous requests at the budget boundary.

## Phase 3 acceptance criteria

- [ ] Concurrency tests demonstrate that limits cannot be bypassed with parallel requests.
- [ ] Legitimate normal-rate use remains unaffected.
- [ ] AI provider failures do not produce unbounded spend or resident-facing 5xx details.

---

# Phase 4 — Request, CSRF, and privacy hardening

## 4.1 Protect staff mutations

- [ ] Inventory every state-changing admin route and Server Action.
- [ ] Require appropriate staff authorization for each mutation.
- [ ] Validate `Origin` against the configured canonical origin for cookie-authenticated mutations.
- [ ] Confirm `Host` and trusted proxy behavior is correct on Vercel.
- [ ] Convert any side-effectful GET endpoint to POST, PUT, PATCH, or DELETE.
- [ ] Add CSRF tests for missing, foreign, and valid origins.
- [ ] Do not rely on CORS alone as CSRF protection.

## 4.2 Bound request bodies

- [ ] Add a reusable bounded JSON parser for route handlers.
- [ ] Reject oversized requests before expensive parsing or AI calls.
- [ ] Set field-specific limits for resident free text, reports, and admin inputs.
- [ ] Return `413 Payload Too Large` where appropriate.
- [ ] Add tests for boundary-sized and oversized payloads.

## 4.3 Reduce AI privacy risk

- [ ] Clearly disclose when resident text may be processed by an external AI provider.
- [ ] Do not send voter UUIDs, raw cookies, network digests, staff IDs, or unrelated profile fields to AI providers.
- [ ] Improve PII detection beyond basic regex replacement.
- [ ] Minimize prompt and response logging.
- [ ] Document provider retention, regional processing, and deletion behavior.
- [ ] Provide a deterministic or human-contact fallback when AI is unavailable.

## 4.4 Remove permanent hard-coded super-admin behavior

- [ ] Replace the hard-coded super-admin in `lib/staff.ts` with configuration or database-managed roles.
- [ ] Require an auditable privileged-role assignment process.
- [ ] Ensure the application cannot accidentally remove the last authorized administrator without a recovery process.
- [ ] Add authorization tests for every staff role.

---

# Phase 5 — Security headers and response hygiene

## 5.1 Add headers carefully

File to review: `next.config.mjs`.

- [ ] Keep the existing HSTS, `nosniff`, frame-denial, and referrer protections.
- [ ] Add a Content Security Policy in report-only mode first.
- [ ] Inventory required origins for Supabase, analytics, maps, images, fonts, and AI-related browser requests.
- [ ] Remove unsafe CSP sources where possible; use nonces or hashes for scripts if required.
- [ ] Promote CSP to enforcement only after preview and production reports show no required resources are blocked.
- [ ] Add a restrictive `Permissions-Policy` for unused browser capabilities.
- [ ] Evaluate `Cross-Origin-Opener-Policy` and `Cross-Origin-Resource-Policy` against authentication and sharing behavior.
- [ ] Remove broad `Access-Control-Allow-Origin: *` from HTML responses unless there is a documented requirement.
- [ ] Define CORS per API route where cross-origin API access is intentionally supported.

## 5.2 Sanitize errors

- [ ] Audit public responses for raw database, provider, stack, and configuration errors.
- [ ] Return stable generic error codes/messages to clients.
- [ ] Log internal details server-side with sensitive values redacted.
- [ ] Remove production debug fields.
- [ ] Add tests confirming secrets and internal messages never appear in error responses.

## Phase 5 acceptance criteria

- [ ] Registration, maps, Supabase calls, sharing, analytics, and staff login work under enforced headers.
- [ ] Browser console has no unexpected CSP violations.
- [ ] A header scan confirms CSP, HSTS, Permissions Policy, referrer policy, clickjacking protection, and MIME protection.

---

# Phase 6 — Accessibility and display fixes

## 6.1 Correct color contrast

Files include `app/globals.css`, `components/ChartsInner.tsx`, report forms, poll version controls, deletion pages, and staff poll pages.

- [ ] Darken orange button backgrounds or use an accessible dark foreground.
- [ ] Meet at least WCAG AA contrast:
  - [ ] 4.5:1 for normal text
  - [ ] 3:1 for large text and meaningful UI graphics
- [ ] Replace raw brand-color text classes with semantic foreground tokens.
- [ ] Define explicit light and dark heading, body, muted, border, and interactive colors.
- [ ] Test normal, hover, focus, active, disabled, error, and selected states.
- [ ] Verify charts and labels remain distinguishable without relying on color alone.

## 6.2 Correct document language

Files include `app/layout.tsx` and `lib/use-lang.ts`.

- [ ] Update `document.documentElement.lang` when switching language.
- [ ] Persist language in a cookie.
- [ ] Read the cookie server-side so the initial HTML has `lang="en"` or `lang="sw"` before hydration.
- [ ] Translate the skip link and other persistent navigation labels.
- [ ] Confirm language switching does not cause hydration warnings.

## 6.3 Improve keyboard and screen-reader interaction

- [ ] Implement expected arrow-key behavior for custom star and emoji radio groups in `components/PollForm.tsx`.
- [ ] Preserve native form semantics or use a correctly implemented roving-tabindex pattern.
- [ ] Scroll the active ward combobox option into view.
- [ ] Keep `aria-activedescendant`, expanded state, labels, and option selection synchronized.
- [ ] Associate registration errors with fields using `aria-describedby`.
- [ ] Focus the first invalid registration field after failed submission.
- [ ] Announce asynchronous success and error states appropriately.
- [ ] Ensure the skip link appears above all sticky and floating content.

## 6.4 Improve mobile presentation

- [ ] Give charts responsive minimum widths or mobile-specific layouts.
- [ ] Verify labels do not overlap or become unreadably compressed.
- [ ] Increase staff touch targets to approximately 44×44 CSS pixels.
- [ ] Add bottom spacing so the floating WhatsApp control cannot cover footer content or actions.
- [ ] Add a visual overflow cue for horizontally scrollable navigation.
- [ ] Test at 320px, 375px, 768px, and common desktop widths.
- [ ] Test 200% browser zoom and increased text spacing.

## 6.5 Add route metadata

- [ ] Add meaningful titles and descriptions to major public and staff routes.
- [ ] Prevent private staff data from appearing in metadata or previews.
- [ ] Preserve the existing dynamic poll/results metadata behavior.

## Phase 6 acceptance criteria

- [ ] Axe reports no serious or critical violations on core routes.
- [ ] Core resident workflows are usable with keyboard only.
- [ ] Core workflows are understandable with a screen reader.
- [ ] Light and dark themes meet contrast requirements.
- [ ] English and Kiswahili set the correct document language.
- [ ] No critical content is covered or clipped at supported viewport sizes.

---

# Phase 7 — Make Vercel the only deployment target

Production currently responds from Vercel. Remove stale Netlify configuration and documentation to prevent accidental deployments to a differently configured environment.

## 7.1 Confirm Vercel ownership before removal

- [ ] Confirm `www.sautimtaani.site` and the apex redirect are attached to the intended Vercel project.
- [ ] Confirm Vercel holds all required production environment variables.
- [ ] Confirm the moderation cron in `vercel.json` is active and authenticated correctly.
- [ ] Confirm GitHub integration deploys the intended branch and repository.
- [ ] Confirm preview deployments do not use production secrets unnecessarily.
- [ ] Record the Vercel project and deployment ownership in project documentation without committing secrets.

## 7.2 Remove Netlify files and references

- [x] Delete `netlify.toml` (removed in working tree — commit pending).
- [ ] Remove or rename `sauti-mtaani-nairobi-build-prompt-netlify.md` if it is obsolete; retain only historically useful content with a clear archived label.
- [ ] Search the entire repository for `Netlify`, `netlify`, and Netlify-specific environment variables.
- [ ] Remove obsolete Netlify build, redirect, function, badge, and deployment instructions.
- [ ] Update `README.md`, `DECISIONS.md`, and operational documentation to state that Vercel is the sole production target.
- [ ] Remove any Netlify GitHub app, deploy hook, status check, DNS record, and site configuration after confirming they are unused.
- [ ] Do not remove DNS records until Vercel ownership and certificate health are verified.

## 7.3 Verify deployment after removal

- [ ] Run the production build locally with Node 22.
- [ ] Push the removal through a Vercel preview deployment first.
- [ ] Verify redirects, static assets, API routes, middleware, Supabase sessions, and cron configuration.
- [ ] Promote only after the preview passes.
- [ ] Confirm the canonical production response continues to report Vercel and valid HSTS.

## Phase 7 acceptance criteria

- [ ] No active repository configuration claims Netlify is production.
- [ ] `netlify.toml` is absent.
- [ ] No required behavior depended on a Netlify-only redirect or header.
- [ ] Vercel preview and production health checks pass.
- [ ] Domain, TLS, cron, API routes, and authentication continue working.

---

# Phase 8 — CI/CD hardening

Files include `.github/workflows/ci.yml` and `.github/workflows/health.yml`.

## 8.1 Restrict workflow permissions

- [ ] Set explicit least privilege, normally:

  ```yaml
  permissions:
    contents: read
  ```

- [ ] Grant additional permissions only to the specific job that requires them.
- [ ] Pin third-party actions to trusted versions or full commit SHAs according to project policy.

## 8.2 Add security and dependency checks

- [ ] Add `npm audit --omit=dev` or an approved alternative with a documented severity policy.
- [ ] Enable Dependabot or Renovate for npm and GitHub Actions.
- [ ] Enable CodeQL for JavaScript/TypeScript.
- [ ] Keep GitHub secret scanning and push protection enabled where available.
- [ ] Add a migration/static check that detects unintended grants to aggregate views.

## 8.3 Add browser and accessibility coverage

- [ ] Add Playwright smoke tests for:
  - [ ] Home page and navigation
  - [ ] Language switching
  - [ ] Registration
  - [ ] Poll submission
  - [ ] Duplicate-vote handling
  - [ ] Results and suppression behavior
  - [ ] Deletion request
  - [ ] Staff login and one authorized mutation using safe test data
- [ ] Add Axe checks to core public pages and forms.
- [ ] Run browser tests against an isolated test database or deterministic fixtures, never production.

## 8.4 Improve deployment confidence

- [ ] Add workflow concurrency to cancel superseded runs for the same branch.
- [ ] Require CI checks through branch protection before merging into `main`.
- [ ] Add a post-deployment smoke test for the canonical site and `/api/health`.
- [ ] Ensure production deployment failure cannot be hidden by a passing source CI run.
- [ ] Document rollback to the previous Vercel deployment.

## 8.5 Historical Actions cleanup

- [ ] Treat old `BuildFailed` startup-failure records as historical unless they reappear.
- [ ] If new runs appear, inspect workflow ID `407788294` through authenticated repository settings/API access.
- [ ] Do not weaken or remove active CI checks merely to hide historical failures.

## Phase 8 acceptance criteria

- [ ] Pull requests require typecheck, lint, unit tests, build, security checks, and selected browser tests.
- [ ] Workflows use explicit least-privilege permissions.
- [ ] Production smoke tests distinguish source CI success from deployment health.
- [ ] Dependency and static-analysis findings have documented triage rules.

---

# Phase 9 — Contributor-history cleanup as a separate project

**Status (2026-11-11):** Git rewrite complete. Open owner follow-ups (sidebar, branch protection, collaborators) are tracked in `CONTRIBUTOR_CLEANUP.md`. Do not re-run `filter-repo` without a new authorization and backup.

This work is unrelated to application correctness and must not be combined with security fixes or deployment changes.

- [x] Create a complete mirror backup of all branches, tags, and refs (see `CONTRIBUTOR_CLEANUP.md` — Outcome record).
- [x] Identify every commit attributed to `codebuff-team` and `cursoragent` by author and committer email.
- [x] Decide whether commits should be removed or retained with corrected author/committer metadata (trailer removed via rewrite).
- [x] Review signed commits, tags, pull requests, releases, and deployment references that history rewriting would invalidate.
- [x] Use `git filter-repo` on a disposable mirror, not the primary working copy.
- [x] Verify the rewritten tree preserves all intended application files and behavior.
- [x] Run the full test and build suite against the rewritten history.
- [ ] Coordinate clone reset for **RealDevRay** and **rayklanderman** only (owner — see `CONTRIBUTOR_CLEANUP.md`).
- [x] Force-push only after explicit approval and authenticated GitHub access are available.
- [ ] Wait for GitHub contributor statistics to refresh; contact GitHub Support if unreachable cached commits remain visible (owner — sidebar evidence pending).
- [x] Do not delete and recreate the repository solely to change the contributor list.

---

# Release validation checklist for every phase

## Automated

- [ ] `npm ci --no-audit --no-fund`
- [ ] `npm run typecheck`
- [ ] `npm run lint`
- [ ] `npm test`
- [ ] `npm run build`
- [ ] Relevant targeted security regression tests
- [ ] Relevant Playwright tests
- [ ] Relevant Axe checks
- [ ] Dependency/security scan reviewed

## Manual resident checks

- [ ] English and Kiswahili navigation work.
- [ ] Registration works with cookies enabled.
- [ ] Missing/invalid identity fails safely without data leakage.
- [ ] Eligible voting works once and duplicate voting is rejected.
- [ ] Results load and small groups remain suppressed.
- [ ] Deletion requests are identity-bound and idempotent.
- [ ] Mobile and keyboard interaction remain usable.
- [ ] Light and dark themes remain readable.

## Manual staff checks

- [ ] Staff login and logout work.
- [ ] Unauthorized users cannot access staff routes or mutations.
- [ ] Every role can perform only its intended actions.
- [ ] Poll management and reports work.
- [ ] Audit logs record useful events without sensitive request contents.

## Production checks

- [ ] `https://sautimtaani.site` redirects to the intended canonical host.
- [ ] The canonical host returns `200`.
- [ ] `/api/health` succeeds.
- [ ] Security headers are present and do not break resources.
- [ ] Vercel deployment corresponds to the reviewed commit.
- [ ] Scheduled moderation and health workflows run successfully.
- [ ] Error rate, latency, authorization failures, and rate-limit responses are monitored after release.

# Definition of done

The remediation is complete only when:

- [ ] Public identity-sensitive actions are bound to server-validated cookies, not body UUIDs.
- [ ] Exact aggregate database views are unavailable to public Supabase roles.
- [ ] Rate and AI-budget reservations are atomic.
- [ ] Staff mutations enforce authorization and same-origin protections.
- [ ] Request bodies are bounded and public errors are sanitized.
- [ ] Core pages meet WCAG AA contrast and keyboard requirements.
- [ ] The document language follows the selected English/Kiswahili language.
- [ ] Vercel is the sole documented and configured production deployment target.
- [ ] `netlify.toml` and obsolete Netlify references have been removed safely.
- [ ] CI includes security, dependency, browser, and accessibility checks.
- [ ] All automated checks pass under Node 22.
- [ ] Preview and production smoke tests pass with no critical regression.
