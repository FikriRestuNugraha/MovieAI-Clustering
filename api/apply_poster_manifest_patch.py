#!/usr/bin/env python3
"""Apply only explicitly approved TMDB poster candidates to a manifest copy.

Usage (from repository root):
    python api/apply_poster_manifest_patch.py \
        --manifest data/processed/poster_manifest.csv \
        --patch data/processed/poster_manifest_patch_template.csv \
        --output data/processed/poster_manifest_patched.csv

Before running, set approval=YES only on rows manually verified by a reviewer.
This script never edits the input manifest or patch file.
"""
from __future__ import annotations
import argparse
from pathlib import Path
import sys
import pandas as pd

REQUIRED_MANIFEST = {"source_id", "content_type", "poster_url", "provider", "status"}
REQUIRED_PATCH = {"source_id", "candidate_media_type", "poster_url_candidate", "approval"}

def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--manifest", default="data/processed/poster_manifest.csv")
    parser.add_argument("--patch", default="data/processed/poster_manifest_patch_template.csv")
    parser.add_argument("--output", default="data/processed/poster_manifest_patched.csv")
    args = parser.parse_args()
    manifest_path, patch_path, output_path = map(Path, (args.manifest, args.patch, args.output))
    if not manifest_path.exists() or not patch_path.exists():
        print("ERROR: file manifest atau patch tidak ditemukan.", file=sys.stderr)
        return 2
    manifest = pd.read_csv(manifest_path)
    patch = pd.read_csv(patch_path)
    if not REQUIRED_MANIFEST.issubset(manifest.columns):
        print(f"ERROR: kolom manifest kurang: {sorted(REQUIRED_MANIFEST-set(manifest.columns))}", file=sys.stderr)
        return 2
    if not REQUIRED_PATCH.issubset(patch.columns):
        print(f"ERROR: kolom patch kurang: {sorted(REQUIRED_PATCH-set(patch.columns))}", file=sys.stderr)
        return 2
    if manifest.source_id.duplicated().any() or patch.source_id.duplicated().any():
        print("ERROR: source_id duplikat ditemukan.", file=sys.stderr)
        return 2
    approved = patch.loc[patch.approval.fillna("").astype(str).str.strip().str.upper().eq("YES")].copy()
    if approved.empty:
        print("Tidak ada baris approval=YES. Tidak ada file baru yang dibuat dan manifest tetap tidak berubah.")
        print("Periksa poster_manifest_patch_template.csv, verifikasi kandidat, lalu ubah approval menjadi YES hanya untuk judul yang benar.")
        return 0
    missing_ids = sorted(set(approved.source_id) - set(manifest.source_id))
    if missing_ids:
        print(f"ERROR: source_id tidak ditemukan di manifest: {missing_ids}", file=sys.stderr)
        return 2
    index = manifest.set_index("source_id")
    errors=[]
    for _, row in approved.iterrows():
        old = index.loc[row.source_id]
        url = str(row.poster_url_candidate).strip()
        media = str(row.candidate_media_type).strip().lower()
        expected = "movie" if str(old.content_type).strip().lower() == "movie" else "tv" if str(old.content_type).strip().lower() in {"series", "tv", "series/tv"} else ""
        if str(old.status).strip().lower() != "not_found":
            errors.append(f"{row.source_id}: status sumber bukan not_found")
        if media != expected:
            errors.append(f"{row.source_id}: media_type {media!r} tidak cocok dengan content_type {old.content_type!r}")
        if not url.startswith("https://image.tmdb.org/t/p/"):
            errors.append(f"{row.source_id}: URL poster bukan URL image TMDB yang valid")
    if errors:
        print("ERROR: validasi patch gagal:", file=sys.stderr)
        for err in errors: print(" -", err, file=sys.stderr)
        return 2
    result = manifest.copy().set_index("source_id")
    for _, row in approved.iterrows():
        sid = row.source_id
        result.at[sid, "poster_url"] = str(row.poster_url_candidate).strip()
        result.at[sid, "provider"] = "TMDB"
        result.at[sid, "status"] = "found"
    result = result.reset_index()[manifest.columns.tolist()]
    if len(result) != len(manifest) or result.source_id.duplicated().any():
        print("ERROR: integritas jumlah baris/source_id gagal; output dibatalkan.", file=sys.stderr)
        return 2
    output_path.parent.mkdir(parents=True, exist_ok=True)
    result.to_csv(output_path, index=False, encoding="utf-8-sig")
    print(f"Berhasil: {len(approved)} poster diperbarui pada salinan {output_path}")
    print(f"Baris total: {len(result)} | found: {(result.status=='found').sum()} | not_found: {(result.status=='not_found').sum()}")
    print("Manifest input tidak diubah.")
    return 0

if __name__ == "__main__":
    raise SystemExit(main())
