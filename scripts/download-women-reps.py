#!/usr/bin/env python3
"""Download KEWOPA portrait URLs for all 47 women representatives."""

from __future__ import annotations

import hashlib
import json
import sys
from concurrent.futures import ThreadPoolExecutor, as_completed
from datetime import date
from io import BytesIO
from pathlib import Path

try:
    import requests
    from PIL import Image
except ImportError:
    print("Install dependencies: pip install requests pillow", file=sys.stderr)
    sys.exit(1)

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "data" / "women-reps-2026.json"
OUT = ROOT / "public" / "images" / "women-reps"
REPORT = ROOT / ".dev" / "docs" / "women-reps-download-report.json"
MAX_BYTES = 2_000_000
TIMEOUT = 20
SESSION = requests.Session()
SESSION.headers.update({"User-Agent": "SautiMtaani-PortraitBot/1.0"})


def url_for(entry: dict) -> str:
    if entry.get("localPortrait"):
        return ""
    base = entry.get("kewopaBase", "2022/10")
    return f"https://www.kewopa.org/wp-content/uploads/{base}/{entry['kewopaFile']}"


def process_entry(entry: dict, hashes: dict[str, str]) -> dict:
    code = entry["code"]
    slug = entry["slug"]
    dest = OUT / f"{code}-{slug}.webp"
    local = entry.get("localPortrait")
    rec = {
        "code": code,
        "county": entry["county"],
        "dest": str(dest.relative_to(ROOT)).replace("\\", "/"),
        "sourceUrl": local or url_for(entry),
        "retrieved": str(date.today()),
        "status": "pending",
        "bytes": 0,
        "sha256": "",
        "note": "",
    }
    if dest.is_file() and dest.stat().st_size > 500:
        rec["status"] = "skipped_existing"
        rec["bytes"] = dest.stat().st_size
        return rec

    if local:
        src_path = ROOT / "public" / local.lstrip("/")
        if not src_path.is_file():
            rec["status"] = "missing_local"
            return rec
        try:
            img = Image.open(src_path).convert("RGB")
            w, h = img.size
            target_w = 320
            if w > target_w:
                nh = int(h * (target_w / w))
                img = img.resize((target_w, nh), Image.Resampling.LANCZOS)
            img.save(dest, "WEBP", quality=82, method=6)
            digest = hashlib.sha256(dest.read_bytes()).hexdigest()
            rec.update({"status": "reuse_local", "sha256": digest, "bytes": dest.stat().st_size, "note": str(src_path)})
            hashes[digest] = rec["dest"]
        except Exception as exc:  # noqa: BLE001
            rec["status"] = "error"
            rec["note"] = str(exc)[:200]
        return rec

    src = url_for(entry)
    try:
        r = SESSION.get(src, timeout=TIMEOUT)
        if r.status_code != 200:
            rec["status"] = f"http_{r.status_code}"
            return rec
        if r.headers.get("content-type", "").startswith("text/html"):
            rec["status"] = "html_response"
            return rec
        if len(r.content) > MAX_BYTES:
            rec["status"] = "too_large"
            return rec
        img = Image.open(BytesIO(r.content))
        img.verify()
        img = Image.open(BytesIO(r.content)).convert("RGB")
        w, h = img.size
        target_w = 320
        if w > target_w:
            nh = int(h * (target_w / w))
            img = img.resize((target_w, nh), Image.Resampling.LANCZOS)
        img.save(dest, "WEBP", quality=82, method=6)
        digest = hashlib.sha256(dest.read_bytes()).hexdigest()
        rec["sha256"] = digest
        rec["bytes"] = dest.stat().st_size
        if digest in hashes:
            rec["status"] = "duplicate_hash"
            rec["note"] = f"same as {hashes[digest]}"
        else:
            hashes[digest] = rec["dest"]
            rec["status"] = "ok"
    except Exception as exc:  # noqa: BLE001
        rec["status"] = "error"
        rec["note"] = str(exc)[:200]
    return rec


def main() -> int:
    manifest = json.loads(DATA.read_text(encoding="utf-8"))
    entries = manifest["entries"]
    OUT.mkdir(parents=True, exist_ok=True)
    REPORT.parent.mkdir(parents=True, exist_ok=True)
    hashes: dict[str, str] = {}
    rows: list[dict] = []

    with ThreadPoolExecutor(max_workers=8) as pool:
        futures = [pool.submit(process_entry, entry, hashes) for entry in entries]
        for fut in as_completed(futures):
            rows.append(fut.result())

    rows.sort(key=lambda r: r["code"])
    ok_status = {"ok", "reuse_local", "skipped_existing"}
    ok = sum(1 for r in rows if r["status"] in ok_status)
    report = {
        "attempted": len(rows),
        "completed": ok,
        "retrieved": str(date.today()),
        "reuseConsent": manifest.get("meta", {}).get("portraitReuseConsent"),
        "rows": rows,
    }
    REPORT.write_text(json.dumps(report, indent=2), encoding="utf-8")
    print(json.dumps({"attempted": len(rows), "completed": ok, "report": str(REPORT)}, indent=2))
    return 0 if ok >= 47 else 1


if __name__ == "__main__":
    raise SystemExit(main())