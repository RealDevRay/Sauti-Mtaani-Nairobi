# Candidate thumbnails — Nairobi Woman Representative 2027 Survey

Drop `.webp` files **in this folder** (`public/candidates/`). Both naming styles
work — whichever you pick is what the leaderboard will load:

| Candidate | Filename (as dropped) | Alt slug that also works |
|---|---|---|
| Esther Passaris — ODM | `Esther Passaris.webp` | `esther-passaris-odm.webp` |
| Faith Nguthu — UDA | `Faith Nguthu.webp` | `faith-nguthu-uda.webp` |
| Millicent Omanga — DCP | `Millicent Omanga.webp` | `millicent-omanga-dcp.webp` |
| Karen Nyamu — UDA | `Karen Nyamu.webp` | `karen-nyamu-uda.webp` |
| Tabitha Mutinda — Wiper | `Tabitha Mutinda.webp` | `tabitha-mutinda-wiper.webp` |
| Chibeka Matara — KANU | `Chibeka Matara.webp` | `chibeka-matara-kanu.webp` |
| Crystal Asige — Linda Mwananchi | `Crystal Asige.webp` | `crystal-asige-linda-mwananchi.webp` |

Until a file exists (or if the name is misspelled), the leaderboard shows an
initials avatar (e.g. `EP`) instead — a missing picture is never an error, so
you can add or replace them one at a time.

## Format

- **Format:** `.webp` (lowercase extension)
- **Shape:** square (1:1) — displayed as a round thumbnail
- **Size:** **320×320 is ideal** (the current set is exactly 320×320);
  anything from 128×128 to 512×512 works, ≤ 60 KB each
- **Crop:** head-and-shoulders portrait, face centred (the circle crops corners)
- **Background:** plain or blurred; avoid busy group photos

## After adding or replacing files

Commit and push — Vercel deploys from GitHub:

```bash
git add public/candidates
git commit -m "Add candidate thumbnails"
git push
```

If you rename a file to something neither listed above, update the mapping in
`lib/candidate-images.ts` (it keys each entry to the candidate's option label)
and the test in `tests/core-polls.test.ts`.
