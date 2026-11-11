# Contributor history cleanup

## How to use this document

| Section | Use |
| --- | --- |
| [Outcome record](#outcome-record) | **Default read.** What was done, current SHAs, verification, open owner actions. |
| [Alternatives](#alternatives-considered) | Why history rewrite was chosen. |
| [Open follow-ups](#open-follow-ups-owner) | Items only the repo owner can close. |
| [Appendix A — Rollback](#appendix-a--rollback) | Restore pre-rewrite history from the backup bundle. |
| [Appendix B — Procedure](#appendix-b--full-procedure-reference-only) | **Reference only.** Do **not** re-run without a fresh preflight, owner authorization, and a new backup. |

This is not an application or Supabase change. It does not require a Vercel deploy.

## Glossary

| Term | Meaning |
| --- | --- |
| **Contributors API** | `GET /repos/{owner}/{repo}/contributors` — authoritative for attribution on reachable commits. |
| **Contributor sidebar / panel** | GitHub repo UI list (often lags the API 24–48 hours). |
| **Contributors graph data** | Internal graph endpoint; counts may differ by one from the API (e.g. 71 vs 72) without implying bad attribution. |
| **`cursoragent`** | GitHub user linked to `Co-authored-by: Cursor <cursoragent@cursor.com>` trailers. |
| **`codebuff-team`** | Codebuff bot account; never appeared as author/committer on reachable `main` in this repo. |

---

## Status

**Complete — pending owner confirmation** (updated 2026-11-11 after EGM doc review).

- Git history cleanup on `main` is **done**. Do **not** run another `filter-repo` pass for the same issue.
- Two owner-only items remain: [branch protection](#open-follow-ups-owner), [collaborator resync](#open-follow-ups-owner), and [sidebar panel evidence](#open-follow-ups-owner).

---

## Purpose

Remove `codebuff-team` and `cursoragent` from the GitHub **contributor graph** for `RealDevRay/Sauti-Mtaani-Nairobi` by removing reachable commit attribution (especially the Cursor `Co-authored-by` trailer), not by editing app code.

Going forward, `AGENTS.md` forbids bot `Co-authored-by` lines on commits in this project.

---

## Outcome record

### Repository and tip (as of 2026-11-11)

| Item | Value |
| --- | --- |
| Repository | `RealDevRay/Sauti-Mtaani-Nairobi` |
| Remote `main` / local `main` | `d412902c5cd404b45d59ee57be2190bb3198e893` |
| Commits on `main` | 90 |
| Public remote refs | `refs/heads/main` only (no tags, no extra branches verified) |
| Production health | `https://www.sautimtaani.site/api/health` → `200 {"status":"ok"}` (2026-11-11) |
| CI on rewritten tip | `ci` succeeded on `d412902`; `health-check` succeeded 2026-11-11 |

### What caused the unwanted attribution

| Account | Reachable cause on old `main` |
| --- | --- |
| **cursoragent** | Commit `a1fb7d5b1cf5ef74e962439768afc0d759f4fd5c` included `Co-authored-by: Cursor <cursoragent@cursor.com>` while that commit was still an ancestor of `main`. |
| **codebuff-team** | No author/committer on reachable `main`; any UI listing was treated as stale graph/cache, not reachable git metadata. |

### Rewrite result

| Item | Value |
| --- | --- |
| Rewrite tool | `git filter-repo` (executed before this record; see [Appendix B](#appendix-b--full-procedure-reference-only)) |
| Affected commit (old, unreachable from `main`) | `a1fb7d5b1cf5ef74e962439768afc0d759f4fd5c` |
| Rewritten replacement (same tree, new hash) | `3e4c25d2432b27006132c116a87df853fde49343` |
| Attribution on current `main` | No `codebuff`, `cursoragent`, or Cursor co-author trailer in authors, committers, or messages |
| Second rewrite on 2026-11-11 | **Not performed** — verification only |

**Provenance gap:** Exact **force-push timestamp**, **authorizing person**, and **executor** for the original rewrite were not recorded in git. The owner should add them below when confirmed.

```text
Authorization: (pending owner — quote: "Proceed with contributor history rewrite and force-push.")
Performed by:     (pending owner)
Force-push date:  (pending owner — needed for GitHub Support 48h window)
```

**Pre-rewrite `main` tip:** Not captured in this record. Recover from the backup bundle (Appendix A) with `git bundle list-heads <bundle>` if rollback needs the old tip.

### Backup

| Item | Value |
| --- | --- |
| Path (author machine) | `D:\PROFESSIONAL\sauti-mtaani-backup-pre-rewrite.bundle` |
| SHA256 | `a263699603045868e9c95076e1838f4e42380443700a8bc47eaf002306b798cd` |
| Retention | Keep until rewritten `main` has been stable **≥ 90 days** (owner may extend). **Never push the bundle** to GitHub (it contains the old attribution). Copy offsite if possible. |

### GitHub verification (2026-11-11)

| Check | Result |
| --- | --- |
| Contributors API | `rayklanderman` (72), `RealDevRay` (18) — **no** `cursoragent` or `codebuff-team` |
| Contributors graph data | `rayklanderman` (71), `RealDevRay` (18) |
| Commit search (`cursoragent` / `codebuff` in repo) | 0 hits |
| Old commit by SHA URL | GitHub may still serve `a1fb7d5…` by direct URL; it is **not** an ancestor of `main` |
| Reachability | `git merge-base --is-ancestor a1fb7d5… origin/main` → false (verified 2026-11-11) |

**Count note:** API total 90 vs graph sum 89 matches “one commit counted differently” between endpoints; both lists show only the two intended logins.

### Local clone hygiene (2026-11-11)

Editor checkpoint refs under `refs/cline/checkpoints/` had pointed at pre-rewrite commits and made `git log --all` show the Cursor trailer locally. Those refs were deleted in the primary clone; they are never pushed. **Preflight** for any future rewrite must include `git for-each-ref refs/`.

### Application validation (post-rewrite, 2026-11-11)

Node.js 22.23.4 — `npm ci`, `npm run typecheck`, `npm run lint`, `npm test`, `npm run build` — all passed (202 tests, 22 files).

### Why ordinary edits would not have worked

GitHub’s contributor list follows **git attribution**. These do **not** remove bot accounts from the graph:

- `.mailmap`
- New commits under a human account
- Editing source files or redeploying
- Deleting local branches while old commits stay reachable on the remote

---

## Alternatives considered

| Option | Verdict |
| --- | --- |
| Wait 24–48h / GitHub Support only | Valid if API already clean; **API was clean** but sidebar could still lag. Support remains the path if UI stays wrong after 48h. |
| `.mailmap` | Does not reliably change GitHub’s contributor graph. |
| Delete and recreate repository | Loses issues, PRs, integrations; unnecessary once history is rewritten. |
| Orphan squash / new history only | Same force-push cost; full `filter-repo` already done with identical tree preservation. |
| Second `filter-repo` for doc cleanup | **Rejected** — no reachable attribution left on `main`. |

---

## Open follow-ups (owner)

| Item | Action |
| --- | --- |
| **Branch protection** | Confirm in GitHub **Settings → Rules / Branch protection** that nothing was left weakened for force-push. Record date and “unchanged” or “restored to …” in the provenance block above. *2026-11-11 note: CLI token had push access, not admin; rulesets API returned none.* |
| **Collaborators** | Only **two** accounts work this repo: **RealDevRay** and **rayklanderman**. Each must reset to `origin/main` at `d412902…` or re-clone after the rewrite. No other collaborators are expected. |
| **Contributor sidebar** | Record **what the repo sidebar shows** on a given date (screenshot or text). On 2026-11-11 a report showed **four** avatars while the **API listed two** — treat as cache until 48h after force-push, then open Support if unchanged. |
| **Provenance block** | Fill authorization, performer, and force-push date in [Outcome record](#outcome-record). |
| **GitHub Support** | Only if after **48 hours** from force-push the **sidebar** still lists `cursoragent` or `codebuff-team` while the API does not. Use [Appendix C](#appendix-c--github-support). |

---

## Completion criteria

| Criterion | State | Evidence |
| --- | --- | --- |
| Verified backup exists | Done | Bundle path + SHA256 above |
| No unwanted attribution on remote `main` | Done | Log search + API + ancestry check 2026-11-11 |
| Tree preserved (app still builds/tests) | Done | npm validation above |
| Force-push applied | Done | `origin/main` = `d412902…` |
| CI / health on new tip | Done | Noted above |
| Contributors API lists only intended users | Done | 2026-11-11 |
| Contributor **sidebar** verified or Support engaged | **Open** | Owner panel check |
| Branch protections confirmed | **Open** | Owner UI |
| Collaborators reset / re-cloned | **Open** | Owner confirmation |

---

## Appendix A — Rollback

Use only if the rewrite was **wrong** (wrong commits rewritten, tree damaged). Rollback **restores** Cursor/Codebuff attribution on the graph.

1. Stop all pushes.
2. From the verified bundle:
   ```sh
   git bundle verify /path/to/sauti-mtaani-backup-pre-rewrite.bundle
   git bundle list-heads /path/to/sauti-mtaani-backup-pre-rewrite.bundle
   ```
3. Restore `main` from the bundle (exact commands depend on bundle heads — typically fetch bundle into a temp repo and push).
4. Force-push with lease using the **pre-rewrite** `main` SHA from the bundle:
   ```sh
   git push --force-with-lease=main:<expected-old-sha> origin main
   ```
5. Restore branch protection, re-run CI, notify collaborators.

Do not delete the bundle until the [retention](#backup) window ends.

---

## Appendix B — Full procedure (reference only)

> **Warning:** The production rewrite is **complete**. This appendix exists for audit, rollback context, and **hypothetical** future incidents. Re-execution requires a new owner authorization, new backup, and full preflight.

### Estimated effort (if run from scratch)

~10–20 minutes for git steps, plus optional Node validation, plus 24–48h for GitHub UI cache. Does not include owner coordination.

### B.1 Preflight (verify before any new rewrite)

- Explicit owner wording: *Proceed with contributor history rewrite and force-push.*
- Notify collaborators; freeze pushes.
- Confirm repo: `RealDevRay/Sauti-Mtaani-Nairobi`.
- `git fetch --prune origin`; list all refs: `git branch -a`, `git tag -l`, `git for-each-ref refs/`.
- Record `git rev-parse origin/main`.
- `gh auth status`; use owning account for API (`gh auth switch --user RealDevRay` if needed).
- Export branch protection/ruleset settings **before** temporarily allowing force-push (admin token).

### B.2 Find unwanted attribution

```sh
git --no-pager log --all --format='%H %an <%ae> | %cn <%ce> | %s'
```

Message search (Unix):

```sh
git --no-pager log --all --format='commit %H%n%B%n---' | grep -i -E 'codebuff|cursoragent|cursor agent'
```

Windows (PowerShell): use `findstr /i` instead of `grep`; **exit code 1 with no output means clean**.

Also scan **all** remote branches, tags, and local-only refs (`refs/cline/`, etc.).

### B.3 Backup

```sh
git bundle create ../Sauti-Mtaani-before-contributor-cleanup.bundle --all
git bundle verify ../Sauti-Mtaani-before-contributor-cleanup.bundle
```

Store checksum; never push the bundle to the same GitHub repo.

### B.4 Rewrite with `git filter-repo`

Prefer a **disposable mirror clone**, not the only working copy.

Remove the exact trailer (and any verified Codebuff lines if present on reachable refs):

```text
Co-authored-by: Cursor <cursoragent@cursor.com>
```

Example pattern (adjust paths; test in mirror first):

```sh
git filter-repo --force \
  --message-callback '
import re
if b"Co-authored-by: Cursor <cursoragent@cursor.com>" in message:
    message = re.sub(
        rb"\nCo-authored-by: Cursor <cursoragent@cursor.com>\n?",
        b"",
        message,
    )
return message
'
```

The **2025 execution** used `git filter-repo` with a message-focused rewrite; a local `.git/filter-repo/commit-map` existed transiently and was **not** retained in the repo. Preserve `commit-map` and the exact command in your run notes next time.

Requirements: preserve trees and legitimate author/committer data; rewrite every **pushed** ref that still carries attribution.

### B.5 Verify locally

Repeat B.2 searches (expect no matches on refs to push).

Compare trees:

```sh
git rev-parse <old-tip>^{tree}
git rev-parse <new-tip>^{tree}
```

Node 22 validation:

```sh
npm ci --no-audit --no-fund
npm run typecheck && npm run lint && npm test && npm run build
```

### B.6 Force-push and restore protection

```sh
git push --force-with-lease=main:<expected-new-sha> origin main
```

If the lease fails, stop and reconcile with remote.

Restore branch protection immediately after push.

### B.7 Verify GitHub

```sh
git fetch origin && git rev-parse origin/main
```

API: `https://api.github.com/repos/RealDevRay/Sauti-Mtaani-Nairobi/contributors?per_page=100`

Confirm old SHAs are not ancestors of `main`:

```sh
git merge-base --is-ancestor <old-bad-commit> origin/main
# expect exit 1
```

### B.8 Collaborator recovery

```sh
git fetch origin
git switch main
git reset --hard origin/main
```

---

## Appendix C — GitHub Support

Contact Support only if **48+ hours** after **documented force-push time** the **sidebar** still shows `cursoragent` or `codebuff-team` while the Contributors API does not.

Include:

- Repository: `RealDevRay/Sauti-Mtaani-Nairobi`
- Unwanted logins
- Force-push date/time (from provenance block)
- Old commit: `a1fb7d5b1cf5ef74e962439768afc0d759f4fd5c`
- Current `main`: `d412902c5cd404b45d59ee57be2190bb3198e893`
- API response showing only `rayklanderman` and `RealDevRay`
- Confirmation no public branch/tag keeps old commits reachable
- Request contributor graph recompute

---

## Historical note (pre-rewrite discovery)

Before the rewrite, the only **reachable** Cursor attribution on `main` was commit `a1fb7d5…` with the Co-authored-by trailer above. Codebuff was absent from reachable history. This section is **historical** as of completion.
