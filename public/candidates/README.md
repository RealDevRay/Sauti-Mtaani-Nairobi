# Candidate thumbnails — Nairobi Woman Representative 2027 Survey

Drop `.webp` files **in this folder** (`public/candidates/`) using the exact
filenames below. The site serves them at `/candidates/<filename>.webp`.

Until a file exists, the leaderboard shows an initials avatar (e.g. `EP`) instead —
a missing picture is never an error, so you can add them one at a time.

| Candidate | Filename to drop here |
|---|---|
| Esther Passaris — ODM | `esther-passaris-odm.webp` |
| Faith Nguthu — UDA | `faith-nguthu-uda.webp` |
| Millicent Omanga — DCP | `millicent-omanga-dcp.webp` |
| Karen Nyamu — UDA | `karen-nyamu-uda.webp` |
| Tabitha Mutinda — Wiper | `tabitha-mutinda-wiper.webp` |
| Chibeka Matara — KANU | `chibeka-matara-kanu.webp` |
| Crystal Asige — Linda Mwananchi | `crystal-asige-linda-mwananchi.webp` |

## Format

- **Format:** `.webp` (lowercase extension)
- **Shape:** square (1:1) — they are cropped round at display size
- **Size:** 256×256 recommended, 128×128 minimum; keep each file ≤ 60 KB
- **Crop:** head-and-shoulders portrait, face centred (the circle crops the corners)
- **Background:** plain or blurred; avoid busy group photos

## After adding files

Commit and push — Vercel deploys from GitHub:

```bash
git add public/candidates
git commit -m "Add candidate thumbnails"
git push
```

If a filename changes, update the mapping in `lib/candidate-images.ts`
(it keys each entry to the candidate's option label) and its test in
`tests/core-polls.test.ts`.
