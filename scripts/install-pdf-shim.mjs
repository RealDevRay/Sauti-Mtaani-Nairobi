/**
 * Install the @react-pdf/hyphenate CJS-compatible shim.
 *
 * Why this exists: @react-pdf/textkit 7 imports `@react-pdf/hyphenate/en-us`,
 * but the published @react-pdf/hyphenate 0.1.0 is ESM-only — its `exports`
 * map has no `require` condition, so any CJS require of the renderer chain
 * fails with ERR_PACKAGE_PATH_NOT_EXPORTED. That is exactly what crashed
 * /api/admin/reports/combined (PDF 500) and later the Vercel build's
 * page-data collection step.
 *
 * A `file:` npm override was tried first, but npm recorded the substitution
 * in the lockfile as a symlink to a path that does not exist on a fresh
 * clone (node_modules/@react-pdf/textkit/vendor/...), which broke the Vercel
 * build. A postinstall copy is deterministic everywhere: npm installs the
 * real registry package, we then overwrite it in place — no symlinks, no
 * lockfile entries that reference workspace files.
 *
 * Idempotent: cheap to re-run, safe on every install, and logs nothing when
 * already in place. Never fails the install — if the copy cannot run, report
 * generation degrades (PDF fails) without breaking unrelated builds.
 */
import { copyFileSync, mkdirSync, readdirSync, rmSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const src = join(root, "vendor", "@react-pdf", "hyphenate");

function hyphenateDirs(base) {
  const out = new Set();
  const explicitCandidates = [
    join(base, "node_modules", "@react-pdf", "hyphenate"),
    join(base, "node_modules", "@react-pdf", "textkit", "node_modules", "@react-pdf", "hyphenate"),
    join(base, "node_modules", "@react-pdf", "layout", "node_modules", "@react-pdf", "textkit", "node_modules", "@react-pdf", "hyphenate"),
    join(base, "node_modules", "@react-pdf", "renderer", "node_modules", "@react-pdf", "textkit", "node_modules", "@react-pdf", "hyphenate"),
  ];
  for (const dir of explicitCandidates) {
    try {
      readdirSync(dir);
      out.add(dir);
    } catch {
      /* not installed there */
    }
  }

  // Also recursively search node_modules up to depth 5 for any nested @react-pdf/hyphenate
  function search(dir, depth = 0) {
    if (depth > 5) return;
    try {
      const entries = readdirSync(dir, { withFileTypes: true });
      for (const e of entries) {
        if (!e.isDirectory()) continue;
        const full = join(dir, e.name);
        if (e.name === "@react-pdf") {
          const target = join(full, "hyphenate");
          try {
            readdirSync(target);
            out.add(target);
          } catch { /* not present */ }
        } else if (e.name !== ".bin" && e.name !== ".git" && e.name !== ".cache") {
          search(full, depth + 1);
        }
      }
    } catch { /* unreadable directory */ }
  }
  search(join(base, "node_modules"));

  return Array.from(out);
}

try {
  // Sanity: the vendored shim must be present.
  readdirSync(join(src, "lib"));

  let patched = 0;
  for (const dir of hyphenateDirs(root)) {
    rmSync(dir, { recursive: true, force: true });
    mkdirSync(dirname(dir), { recursive: true });
    cpSyncShim(src, dir);
    patched += 1;
  }
  if (patched > 0) console.log(`[pdf-shim] @react-pdf/hyphenate replaced with the CJS-compatible shim in ${patched} location(s).`);
} catch (err) {
  console.warn(`[pdf-shim] skipped: ${err instanceof Error ? err.message : String(err)}`);
}

/** Recursive copy that keeps the shim source out of node_modules plumbing. */
function cpSyncShim(from, to) {
  mkdirSync(to, { recursive: true });
  for (const entry of readdirSync(from, { withFileTypes: true })) {
    const s = join(from, entry.name);
    const d = join(to, entry.name);
    if (entry.isDirectory()) cpSyncShim(s, d);
    else copyFileSync(s, d);
  }
}
