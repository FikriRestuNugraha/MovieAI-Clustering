from __future__ import annotations

import argparse
import csv
import os
import re
import time
from pathlib import Path
from typing import Any

import pandas as pd
import requests

from api.main import (
    TMDB_IMAGE_BASE,
    _poster_candidate_score,
    _tmdb_poster_lookup,
)

ROOT = Path(__file__).resolve().parents[1]
CATALOG = ROOT / "data" / "processed" / "movies_clean.csv"
DEFAULT_OUTPUT = ROOT / "data" / "processed" / "poster_manifest.csv"
FIELDS = ["source_id", "title", "content_type", "poster_url", "provider", "status"]


def omdb_poster(title: str, content_type: str, api_key: str) -> str | None:
    clean_title = re.sub(
        r"\s*\((?:18|19|20)\d{2}\)\s*$",
        "",
        title.strip(),
    )
    year_match = re.search(r"\(((?:18|19|20)\d{2})\)\s*$", title.strip())

    base_params = {
        "apikey": api_key,
        "t": clean_title or title.strip(),
        "type": "series" if content_type == "Series" else "movie",
    }

    attempts = []
    if year_match:
        attempts.append({**base_params, "y": year_match.group(1)})

    # Percobaan kedua tanpa tahun jika pencarian pertama gagal.
    attempts.append(base_params)

    for params in attempts:
        try:
            response = requests.get(
                "https://www.omdbapi.com/",
                params=params,
                timeout=15,
            )
            response.raise_for_status()
            payload = response.json()

            poster = (
                payload.get("Poster")
                if payload.get("Response") == "True"
                else None
            )

            if (
                isinstance(poster, str)
                and poster.startswith("https://")
                and poster != "N/A"
            ):
                return poster

        except (requests.RequestException, ValueError, TypeError):
            continue

    return None


def write_manifest(rows: list[dict[str, str]], output: Path) -> None:
    output.parent.mkdir(parents=True, exist_ok=True)
    temp = output.with_suffix(output.suffix + ".tmp")
    with temp.open("w", newline="", encoding="utf-8-sig") as stream:
        writer = csv.DictWriter(stream, fieldnames=FIELDS)
        writer.writeheader()
        writer.writerows(rows)
    temp.replace(output)


def main() -> None:
    parser = argparse.ArgumentParser(description="Bangun manifest poster MovieAI (TMDB utama, OMDb fallback).")
    parser.add_argument("--output", type=Path, default=DEFAULT_OUTPUT)
    parser.add_argument("--resume-from", type=Path, default=None, help="Baca manifest sumber dan tulis hasil ke --output terpisah.")
    parser.add_argument("--delay", type=float, default=0.05, help="Jeda antarjudul untuk mengurangi beban API.")
    parser.add_argument("--limit", type=int, default=0, help="Batasi jumlah judul untuk uji coba; 0 berarti semua.")
    args = parser.parse_args()

    tmdb_token = os.getenv("TMDB_BEARER_TOKEN", "").strip()
    omdb_key = os.getenv("OMDB_API_KEY", "").strip()
    if not tmdb_token and not omdb_key:
        raise SystemExit("Atur TMDB_BEARER_TOKEN dan/atau OMDB_API_KEY terlebih dahulu.")

    catalog = pd.read_csv(CATALOG, dtype={"source_id": "string"})
    if args.limit > 0:
        catalog = catalog.head(args.limit)

    resume_path = args.resume_from or args.output
    if args.resume_from and not resume_path.exists():
        raise SystemExit(f"File --resume-from tidak ditemukan: {resume_path}")

    existing: dict[str, dict[str, str]] = {}
    if resume_path.exists():
        with resume_path.open(newline="", encoding="utf-8-sig") as stream:
            for row in csv.DictReader(stream):
                if row.get("source_id"):
                    existing[row["source_id"]] = row

    def merged_rows() -> list[dict[str, str]]:
        processed_ids = {row["source_id"] for row in rows}
        untouched = [
            {field: existing[sid].get(field, "") for field in FIELDS}
            for sid in existing
            if sid not in processed_ids
        ]
        return rows + untouched

    rows: list[dict[str, str]] = []
    total = len(catalog)
    for index, item in enumerate(catalog.itertuples(index=False), start=1):
        source_id = str(item.source_id)
        previous = existing.get(source_id)
        if previous and previous.get("status") == "found" and previous.get("poster_url"):
            rows.append({field: previous.get(field, "") for field in FIELDS})
            continue

        title = str(item.title)
        content_type = str(item.content_type)
        poster_url = None
        provider = ""
        if tmdb_token:
            poster_url = _tmdb_poster_lookup(title, content_type, tmdb_token, source_id=source_id)
            if poster_url:
                provider = "TMDB"
        if not poster_url and omdb_key:
            poster_url = omdb_poster(title, content_type, omdb_key)
            if poster_url:
                provider = "OMDb"

        rows.append({
            "source_id": source_id,
            "title": title,
            "content_type": content_type,
            "poster_url": poster_url or "",
            "provider": provider,
            "status": "found" if poster_url else "not_found",
        })
        if index % 25 == 0 or index == total:
            write_manifest(merged_rows(), args.output)
            found = sum(row["status"] == "found" for row in rows)
            print(f"[{index}/{total}] ditemukan {found}, belum ditemukan {index - found}")
        if args.delay > 0:
            time.sleep(args.delay)

    final_rows = merged_rows()
    write_manifest(final_rows, args.output)
    found = sum(row["status"] == "found" for row in final_rows)
    print(f"Selesai: {found}/{len(final_rows)} poster ditemukan; {len(final_rows) - found} perlu audit.")
    print(f"Manifest: {args.output}")
    if args.resume_from:
        print(f"Sumber yang dipertahankan: {args.resume_from}")


if __name__ == "__main__":
    main()
