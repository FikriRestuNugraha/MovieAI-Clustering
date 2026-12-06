from __future__ import annotations

import gzip
import json
import os
import re
import unicodedata
from difflib import SequenceMatcher
from functools import lru_cache
from pathlib import Path
from typing import Any

import numpy as np
import pandas as pd
import requests
from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware


PROJECT_ROOT = Path(__file__).resolve().parents[1]
CATALOG_PATH = PROJECT_ROOT / "data" / "processed" / "movies_clean.csv"
FEATURE_MATRIX_PATH = PROJECT_ROOT / "data" / "processed" / "feature_matrix.csv"
KMEANS_LABELS_PATH = PROJECT_ROOT / "results" / "kmeans_results.csv"
HIERARCHICAL_LABELS_PATH = PROJECT_ROOT / "results" / "hierarchical_labels_k3.json.gz"
COMPARISON_METRICS_PATH = PROJECT_ROOT / "results" / "metrics_comparison.csv"

RANDOM_STATE = 42
DEFAULT_PAGE_SIZE = 24
MAX_PAGE_SIZE = 100
TMDB_API_BASE = "https://api.themoviedb.org/3"
TMDB_IMAGE_BASE = "https://image.tmdb.org/t/p/w500"


def _adjusted_rand_index(labels_a: np.ndarray, labels_b: np.ndarray) -> float:
    """Hitung Adjusted Rand Index dengan NumPy tanpa dependensi scikit-learn."""
    labels_a = np.asarray(labels_a)
    labels_b = np.asarray(labels_b)
    if labels_a.ndim != 1 or labels_b.ndim != 1 or labels_a.shape != labels_b.shape:
        raise ValueError("Kedua array label harus satu dimensi dengan panjang yang sama.")

    n_samples = labels_a.size
    if n_samples < 2:
        return 1.0

    _, codes_a = np.unique(labels_a, return_inverse=True)
    _, codes_b = np.unique(labels_b, return_inverse=True)
    contingency = np.zeros(
        (int(codes_a.max()) + 1, int(codes_b.max()) + 1),
        dtype=np.int64,
    )
    np.add.at(contingency, (codes_a, codes_b), 1)

    def pair_count(values: np.ndarray) -> float:
        values = np.asarray(values, dtype=np.float64)
        return float(np.sum(values * (values - 1.0) / 2.0))

    index = pair_count(contingency)
    sum_rows = pair_count(contingency.sum(axis=1))
    sum_columns = pair_count(contingency.sum(axis=0))
    total_pairs = n_samples * (n_samples - 1) / 2.0
    expected_index = sum_rows * sum_columns / total_pairs
    maximum_index = (sum_rows + sum_columns) / 2.0
    denominator = maximum_index - expected_index

    if denominator == 0:
        return 1.0
    return float((index - expected_index) / denominator)


def _cosine_similarities(query: np.ndarray, candidates: np.ndarray) -> np.ndarray:
    """Hitung cosine similarity untuk satu vektor terhadap beberapa kandidat."""
    query = np.asarray(query, dtype=np.float64).reshape(-1)
    candidates = np.asarray(candidates, dtype=np.float64)
    if candidates.ndim != 2 or candidates.shape[1] != query.size:
        raise ValueError("Dimensi matriks kandidat tidak cocok dengan vektor query.")

    query_norm = float(np.linalg.norm(query))
    candidate_norms = np.linalg.norm(candidates, axis=1)
    denominators = candidate_norms * query_norm
    dot_products = candidates @ query
    return np.divide(
        dot_products,
        denominators,
        out=np.zeros_like(dot_products, dtype=np.float64),
        where=denominators > 0,
    )


def _split_genres(value: Any) -> list[str]:
    if value is None or pd.isna(value):
        return []
    return [item.strip() for item in str(value).split(";") if item.strip()]


def _number(value: Any, digits: int = 2) -> float | None:
    if value is None or pd.isna(value):
        return None
    return round(float(value), digits)


@lru_cache(maxsize=1)
def load_store() -> dict[str, Any]:
    """Load and validate the canonical catalogue, matrix, and both label sets."""
    required_paths = [
        CATALOG_PATH,
        FEATURE_MATRIX_PATH,
        KMEANS_LABELS_PATH,
        HIERARCHICAL_LABELS_PATH,
        COMPARISON_METRICS_PATH,
    ]
    missing = [str(path.relative_to(PROJECT_ROOT)) for path in required_paths if not path.exists()]
    if missing:
        raise RuntimeError(f"Artefak MovieAI belum lengkap: {', '.join(missing)}")

    catalog = pd.read_csv(CATALOG_PATH, dtype={"source_id": "string"})
    matrix = pd.read_csv(FEATURE_MATRIX_PATH, dtype={"source_id": "string"})
    kmeans = pd.read_csv(KMEANS_LABELS_PATH, dtype={"source_id": "string"})
    metrics_frame = pd.read_csv(COMPARISON_METRICS_PATH)

    required_catalog = {
        "source_id",
        "title",
        "content_type",
        "audience_rating",
        "duration_minutes",
        "genres",
        "age_rating",
    }
    required_matrix = {"source_id"}
    required_kmeans = {"source_id", "cluster_kmeans"}
    if not required_catalog.issubset(catalog.columns):
        raise RuntimeError("Kolom katalog MovieAI tidak sesuai kontrak data.")
    if not required_matrix.issubset(matrix.columns):
        raise RuntimeError("Matriks fitur tidak memiliki source_id.")
    if not required_kmeans.issubset(kmeans.columns):
        raise RuntimeError("File label K-Means tidak sesuai kontrak.")
    if len(catalog) != 4563 or len(matrix) != 4563 or len(kmeans) != 4563:
        raise RuntimeError("Jumlah observasi katalog, matriks, dan K-Means harus 4.563.")

    catalog_ids = catalog["source_id"].astype(str).tolist()
    matrix_ids = matrix["source_id"].astype(str).tolist()
    kmeans_ids = kmeans["source_id"].astype(str).tolist()
    if catalog_ids != matrix_ids or catalog_ids != kmeans_ids:
        raise RuntimeError("Urutan source_id katalog, matriks, dan K-Means tidak sama.")
    if len(set(catalog_ids)) != len(catalog_ids):
        raise RuntimeError("source_id katalog harus unik.")

    with gzip.open(HIERARCHICAL_LABELS_PATH, "rt", encoding="utf-8") as stream:
        hierarchical_payload = json.load(stream)
    labels = hierarchical_payload.get("labels", [])
    expected_ids = [
        f"{hierarchical_payload.get('source_id_prefix', 'IMDB_')}{index:04d}"
        for index in range(
            int(hierarchical_payload.get("source_id_start", 1)),
            int(hierarchical_payload.get("source_id_end", len(labels))) + 1,
        )
    ]
    if (
        hierarchical_payload.get("schema_version") != 1
        or hierarchical_payload.get("n_clusters") != 3
        or hierarchical_payload.get("n_rows") != len(catalog)
        or len(labels) != len(catalog)
        or catalog_ids != expected_ids
    ):
        raise RuntimeError("Label Hierarchical tidak cocok dengan kontrak source_id pada katalog.")
    hierarchical_labels = np.asarray(labels, dtype=int)
    if set(np.unique(hierarchical_labels)) != {0, 1, 2}:
        raise RuntimeError("Label Hierarchical harus memiliki tiga cluster (K=3).")

    kmeans_labels = kmeans["cluster_kmeans"].astype(int).to_numpy()
    if set(np.unique(kmeans_labels)) != {0, 1, 2}:
        raise RuntimeError("Label K-Means harus memiliki tiga cluster (K=3).")

    feature_names = [name for name in matrix.columns if name != "source_id"]
    features_frame = matrix[feature_names].apply(pd.to_numeric, errors="coerce")
    feature_values = features_frame.to_numpy(dtype=float)
    if feature_values.shape != (4563, 53) or not np.isfinite(feature_values).all():
        raise RuntimeError("Matriks fitur harus berisi 4.563 observasi × 53 fitur numerik.")

    catalog = catalog.copy()
    catalog["cluster_kmeans"] = kmeans_labels
    catalog["cluster_hierarchical"] = hierarchical_labels
    catalog["audience_rating"] = pd.to_numeric(catalog["audience_rating"], errors="coerce")
    catalog["duration_minutes"] = pd.to_numeric(catalog["duration_minutes"], errors="coerce")
    if catalog[["audience_rating", "duration_minutes"]].isna().any().any():
        raise RuntimeError("Rating atau durasi katalog berisi nilai nonnumerik.")

    required_metric_columns = {"Metrik", "K-Means", "Hierarchical"}
    if not required_metric_columns.issubset(metrics_frame.columns):
        raise RuntimeError("Format results/metrics_comparison.csv tidak sesuai.")
    metrics = metrics_frame.set_index("Metrik")
    metric_names = ["Silhouette", "Davies-Bouldin", "Calinski-Harabasz"]
    if not set(metric_names).issubset(metrics.index):
        raise RuntimeError("Metrik perbandingan belum lengkap.")
    comparison = {
        "kmeans": {
            "silhouette": float(metrics.loc["Silhouette", "K-Means"]),
            "davies_bouldin": float(metrics.loc["Davies-Bouldin", "K-Means"]),
            "calinski_harabasz": float(metrics.loc["Calinski-Harabasz", "K-Means"]),
        },
        "hierarchical": {
            "silhouette": float(metrics.loc["Silhouette", "Hierarchical"]),
            "davies_bouldin": float(metrics.loc["Davies-Bouldin", "Hierarchical"]),
            "calinski_harabasz": float(metrics.loc["Calinski-Harabasz", "Hierarchical"]),
        },
    }

    return {
        "catalog": catalog.reset_index(drop=True),
        "features": feature_values,
        "feature_names": feature_names,
        "comparison": comparison,
        "adjusted_rand_index": float(_adjusted_rand_index(kmeans_labels, hierarchical_labels)),
        "hierarchical_metadata": hierarchical_payload,
    }


def _movie_record(row: pd.Series) -> dict[str, Any]:
    return {
        "source_id": str(row["source_id"]),
        "title": str(row["title"]),
        "content_type": str(row["content_type"]),
        "audience_rating": _number(row["audience_rating"], 1),
        "duration_minutes": _number(row["duration_minutes"], 1),
        "genres": _split_genres(row["genres"]),
        "age_rating": str(row["age_rating"]),
        "cluster_kmeans": int(row["cluster_kmeans"]),
        "cluster_hierarchical": int(row["cluster_hierarchical"]),
    }


def _cluster_profiles(catalog: pd.DataFrame, algorithm: str) -> list[dict[str, Any]]:
    label_column = "cluster_kmeans" if algorithm == "kmeans" else "cluster_hierarchical"
    profiles: list[dict[str, Any]] = []
    for cluster_id, group in catalog.groupby(label_column, sort=True):
        genre_counts: dict[str, int] = {}
        for genres in group["genres"].dropna():
            for genre in _split_genres(genres):
                genre_counts[genre] = genre_counts.get(genre, 0) + 1
        top_genres = [
            {"genre": genre, "count": count}
            for genre, count in sorted(genre_counts.items(), key=lambda item: (-item[1], item[0]))[:5]
        ]
        content_counts = group["content_type"].value_counts()
        profiles.append({
            "cluster": int(cluster_id),
            "count": int(len(group)),
            "movies": int(content_counts.get("Movie", 0)),
            "series": int(content_counts.get("Series", 0)),
            "average_rating": _number(group["audience_rating"].mean(), 3),
            "average_duration_minutes": _number(group["duration_minutes"].mean(), 2),
            "top_genres": top_genres,
            "sample_titles": group["title"].head(5).astype(str).tolist(),
        })
    return profiles


def _genre_summary(catalog: pd.DataFrame, limit: int = 12) -> list[dict[str, Any]]:
    counts: dict[str, int] = {}
    for value in catalog["genres"].dropna():
        for genre in _split_genres(value):
            counts[genre] = counts.get(genre, 0) + 1
    return [
        {"genre": genre, "count": count}
        for genre, count in sorted(counts.items(), key=lambda item: (-item[1], item[0]))[:limit]
    ]


app = FastAPI(
    title="MovieAI API",
    description="API baca-saja untuk katalog, hasil clustering, evaluasi, dan rekomendasi MovieAI.",
    version="1.0.0",
)

default_origins = "http://localhost:5173,http://127.0.0.1:5173,http://localhost:4173"
allowed_origins = [
    origin.strip()
    for origin in os.getenv("MOVIEAI_CORS_ORIGINS", default_origins).split(",")
    if origin.strip()
]
app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=False,
    allow_methods=["GET"],
    allow_headers=["*"],
)


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok", "service": "movieai-api"}


@app.get("/api/dashboard")
def dashboard() -> dict[str, Any]:
    store = load_store()
    catalog: pd.DataFrame = store["catalog"]
    type_counts = catalog["content_type"].value_counts()
    return {
        "summary": {
            "total_titles": int(len(catalog)),
            "movies": int(type_counts.get("Movie", 0)),
            "series": int(type_counts.get("Series", 0)),
            "average_rating": _number(catalog["audience_rating"].mean(), 3),
            "average_duration_minutes": _number(catalog["duration_minutes"].mean(), 2),
            "feature_count": len(store["feature_names"]),
            "cluster_count": 3,
        },
        "genres": _genre_summary(catalog),
        "clusters": {
            "kmeans": _cluster_profiles(catalog, "kmeans"),
            "hierarchical": _cluster_profiles(catalog, "hierarchical"),
        },
        "metrics": store["comparison"],
        "adjusted_rand_index": round(store["adjusted_rand_index"], 6),
        "methodology": {
            "baseline_k": 3,
            "hierarchical_linkage": "ward",
            "distance_metric": "euclidean",
            "silhouette_sample_size": min(2000, len(catalog)),
            "silhouette_random_state": RANDOM_STATE,
            "note": "Silhouette memakai sampel tetap; Davies-Bouldin dan Calinski-Harabasz memakai seluruh observasi.",
        },
    }


@app.get("/api/catalog")
def catalog(
    q: str | None = Query(default=None, max_length=120),
    content_type: str | None = Query(default=None, alias="type"),
    genre: str | None = Query(default=None, max_length=60),
    algorithm: str = Query(default="kmeans"),
    cluster: int | None = Query(default=None, ge=0, le=5),
    sort: str = Query(default="rating"),
    offset: int = Query(default=0, ge=0),
    limit: int = Query(default=DEFAULT_PAGE_SIZE, ge=1, le=MAX_PAGE_SIZE),
) -> dict[str, Any]:
    if algorithm not in {"kmeans", "hierarchical"}:
        raise HTTPException(status_code=400, detail="algorithm harus kmeans atau hierarchical.")
    if sort not in {"rating", "title", "duration"}:
        raise HTTPException(status_code=400, detail="sort harus rating, title, atau duration.")

    data = load_store()["catalog"]
    filtered = data
    if q:
        needle = q.strip().casefold()
        if needle:
            mask = (
                filtered["title"].astype(str).str.casefold().str.contains(needle, regex=False)
                | filtered["genres"].astype(str).str.casefold().str.contains(needle, regex=False)
                | filtered["age_rating"].astype(str).str.casefold().str.contains(needle, regex=False)
                | filtered["source_id"].astype(str).str.casefold().str.contains(needle, regex=False)
            )
            filtered = filtered.loc[mask]
    if content_type:
        value = content_type.strip().casefold()
        if value in {"movie", "film"}:
            filtered = filtered.loc[filtered["content_type"].eq("Movie")]
        elif value in {"series", "serial", "tv"}:
            filtered = filtered.loc[filtered["content_type"].eq("Series")]
        else:
            raise HTTPException(status_code=400, detail="type harus Movie atau Series.")
    if genre:
        genre_key = genre.strip().casefold()
        filtered = filtered.loc[
            filtered["genres"].apply(lambda value: genre_key in {item.casefold() for item in _split_genres(value)})
        ]
    label_column = "cluster_kmeans" if algorithm == "kmeans" else "cluster_hierarchical"
    if cluster is not None:
        filtered = filtered.loc[filtered[label_column].eq(cluster)]

    sort_column = {
        "rating": "audience_rating",
        "title": "title",
        "duration": "duration_minutes",
    }[sort]
    filtered = filtered.sort_values(
        sort_column,
        ascending=(sort == "title"),
        kind="stable",
    )
    total = int(len(filtered))
    page = filtered.iloc[offset:offset + limit]
    return {
        "items": [_movie_record(row) for _, row in page.iterrows()],
        "total": total,
        "offset": offset,
        "limit": limit,
        "algorithm": algorithm,
    }


@app.get("/api/movies/{source_id}")
def movie_detail(source_id: str) -> dict[str, Any]:
    catalog_frame = load_store()["catalog"]
    matches = catalog_frame.loc[catalog_frame["source_id"].astype(str).eq(source_id)]
    if matches.empty:
        raise HTTPException(status_code=404, detail="Judul tidak ditemukan.")
    return _movie_record(matches.iloc[0])


@app.get("/api/clusters/{algorithm}")
def clusters(algorithm: str) -> dict[str, Any]:
    if algorithm not in {"kmeans", "hierarchical"}:
        raise HTTPException(status_code=404, detail="Algoritma tidak dikenal.")
    profiles = _cluster_profiles(load_store()["catalog"], algorithm)
    return {
        "algorithm": algorithm,
        "k": 3,
        "total_titles": sum(item["count"] for item in profiles),
        "profiles": profiles,
    }


@app.get("/api/comparison")
def comparison() -> dict[str, Any]:
    store = load_store()
    return {
        "k": 3,
        "total_titles": len(store["catalog"]),
        "metrics": store["comparison"],
        "adjusted_rand_index": round(store["adjusted_rand_index"], 6),
        "metric_definitions": {
            "silhouette": "Lebih tinggi lebih baik; dihitung pada sampel tetap maksimal 2.000 observasi.",
            "davies_bouldin": "Lebih rendah lebih baik; dihitung pada seluruh observasi.",
            "calinski_harabasz": "Lebih tinggi lebih baik; dihitung pada seluruh observasi.",
            "adjusted_rand_index": "Mengukur kesesuaian dua partisi; 1 berarti identik, nilai sekitar 0 berarti setara acak.",
        },
    }


@app.get("/api/recommendations/{source_id}")
def recommendations(
    source_id: str,
    algorithm: str = Query(default="kmeans"),
    limit: int = Query(default=8, ge=1, le=20),
) -> dict[str, Any]:
    if algorithm not in {"kmeans", "hierarchical"}:
        raise HTTPException(status_code=400, detail="algorithm harus kmeans atau hierarchical.")
    store = load_store()
    catalog_frame: pd.DataFrame = store["catalog"]
    ids = catalog_frame["source_id"].astype(str).to_numpy()
    selected = np.flatnonzero(ids == source_id)
    if len(selected) != 1:
        raise HTTPException(status_code=404, detail="Judul tidak ditemukan.")
    target_index = int(selected[0])
    label_column = "cluster_kmeans" if algorithm == "kmeans" else "cluster_hierarchical"
    target_cluster = int(catalog_frame.iloc[target_index][label_column])
    labels = catalog_frame[label_column].to_numpy(dtype=int)
    candidate_indices = np.flatnonzero(labels == target_cluster)
    candidate_indices = candidate_indices[candidate_indices != target_index]
    if len(candidate_indices) == 0:
        return {"source": _movie_record(catalog_frame.iloc[target_index]), "algorithm": algorithm, "cluster": target_cluster, "items": []}

    similarities = _cosine_similarities(
        store["features"][target_index],
        store["features"][candidate_indices],
    )
    order = np.argsort(similarities)[::-1][:limit]
    output = []
    for position in order:
        row = catalog_frame.iloc[int(candidate_indices[position])]
        record = _movie_record(row)
        record["similarity_score"] = round(float((similarities[position] + 1) * 50), 1)
        output.append(record)
    return {
        "source": _movie_record(catalog_frame.iloc[target_index]),
        "algorithm": algorithm,
        "cluster": target_cluster,
        "items": output,
        "score_note": "Skor kemiripan cosine dipetakan ke skala 0–100 dan bukan probabilitas.",
    }


def _normalize_poster_title(value: str) -> str:
    """Normalisasi judul agar tanda baca, aksen, dan tahun tidak mengganggu pencocokan."""
    without_year = re.sub(r"\s*\((?:18|19|20)\d{2}\)\s*$", "", value.strip())
    normalized = unicodedata.normalize("NFKD", without_year)
    ascii_text = normalized.encode("ascii", "ignore").decode("ascii").casefold()
    return " ".join(re.findall(r"[a-z0-9]+", ascii_text))


def _poster_title_year(value: str) -> str | None:
    match = re.search(r"\(((?:18|19|20)\d{2})\)\s*$", value.strip())
    return match.group(1) if match else None


POSTER_TMDB_OVERRIDES_PATH = PROJECT_ROOT / "api" / "poster_tmdb_overrides.json"


@lru_cache(maxsize=1)
def _load_poster_tmdb_overrides() -> dict[str, dict[str, Any]]:
    """Muat pasangan TMDB terkurasi; file ini terpisah dari manifest runtime."""
    if not POSTER_TMDB_OVERRIDES_PATH.exists():
        return {}
    try:
        payload = json.loads(POSTER_TMDB_OVERRIDES_PATH.read_text(encoding="utf-8"))
        matches = payload.get("matches", {}) if isinstance(payload, dict) else {}
        if not isinstance(matches, dict):
            return {}
        return {
            str(source_id): value
            for source_id, value in matches.items()
            if isinstance(value, dict)
        }
    except (OSError, ValueError, TypeError):
        return {}


def _poster_candidate_score(
    target_title: str,
    candidate: dict[str, Any],
    match_title: str | None = None,
) -> tuple[float, float]:
    """Skor judul lokal/alias terhadap judul TMDB; tahun hanya sinyal pengurutan."""
    target = _normalize_poster_title(match_title or target_title)
    aliases = [
        candidate.get("title"),
        candidate.get("original_title"),
        candidate.get("name"),
        candidate.get("original_name"),
    ]
    candidate_titles = [
        _normalize_poster_title(str(alias))
        for alias in aliases
        if alias and _normalize_poster_title(str(alias))
    ]
    if not target or not candidate_titles:
        return 0.0, 0.0

    target_tokens = set(target.split())
    best_similarity = 0.0
    for candidate_title in candidate_titles:
        candidate_tokens = set(candidate_title.split())
        sequence_score = SequenceMatcher(None, target, candidate_title).ratio()
        overlap_score = (
            2 * len(target_tokens & candidate_tokens) / (len(target_tokens) + len(candidate_tokens))
            if target_tokens and candidate_tokens
            else 0.0
        )
        # Judul TMDB kadang menambahkan subjudul resmi, atau menyimpan judul pendek.
        prefix_score = (
            0.70
            if len(target_tokens) >= 2
            and (
                candidate_title.startswith(target + " ")
                or target.startswith(candidate_title + " ")
            )
            else 0.0
        )
        best_similarity = max(best_similarity, sequence_score, overlap_score, prefix_score)

    target_year = _poster_title_year(target_title)
    date_value = str(candidate.get("release_date") or candidate.get("first_air_date") or "")
    candidate_year = date_value[:4] if len(date_value) >= 4 and date_value[:4].isdigit() else None
    ranked_score = best_similarity
    if target_year and candidate_year:
        if target_year == candidate_year:
            ranked_score += 0.18
        elif abs(int(target_year) - int(candidate_year)) <= 1:
            ranked_score += 0.02
        else:
            ranked_score -= 0.10
    return ranked_score, best_similarity


@lru_cache(maxsize=512)
def _tmdb_poster_by_id_lookup(
    media: str,
    tmdb_id: int,
    expected_year: int,
    token: str,
) -> str | None:
    """Ambil poster dari entitas TMDB terkurasi dan validasi tahun rilisnya."""
    if media not in {"movie", "tv"}:
        return None
    try:
        response = requests.get(
            f"{TMDB_API_BASE}/{media}/{tmdb_id}",
            params={"language": "en-US"},
            headers={"Authorization": f"Bearer {token}", "accept": "application/json"},
            timeout=12,
        )
        response.raise_for_status()
        payload = response.json()
        if not isinstance(payload, dict) or int(payload.get("id", -1)) != int(tmdb_id):
            return None
        date_value = str(payload.get("release_date") if media == "movie" else payload.get("first_air_date") or "")
        candidate_year = date_value[:4] if len(date_value) >= 4 and date_value[:4].isdigit() else None
        if not candidate_year or candidate_year != str(expected_year):
            return None
        poster_path = payload.get("poster_path")
        if not isinstance(poster_path, str) or not poster_path.startswith("/"):
            return None
        return f"{TMDB_IMAGE_BASE}{poster_path}"
    except (requests.RequestException, ValueError, TypeError, KeyError):
        return None


def _poster_search_queries(title: str, override: dict[str, Any] | None) -> list[str]:
    clean_title = re.sub(r"\s*\((?:18|19|20)\d{2}\)\s*$", "", title.strip())
    candidates: list[str] = []
    if override:
        aliases = override.get("search_aliases", [])
        if isinstance(aliases, list):
            candidates.extend(str(value).strip() for value in aliases if isinstance(value, str) and value.strip())
        canonical_title = override.get("canonical_title")
        if isinstance(canonical_title, str) and canonical_title.strip():
            candidates.append(canonical_title.strip())
    candidates.append(clean_title or title.strip())

    queries: list[str] = []
    seen: set[str] = set()
    for candidate in candidates:
        normalized = _normalize_poster_title(candidate)
        if normalized and normalized not in seen:
            queries.append(candidate)
            seen.add(normalized)
        if len(queries) >= 4:
            break
    return queries


@lru_cache(maxsize=2048)
def _tmdb_poster_lookup(
    title: str,
    content_type: str,
    token: str,
    source_id: str | None = None,
) -> str | None:
    """Cari poster via pasangan TMDB terkurasi, lalu beberapa query fallback."""
    media = "tv" if content_type == "Series" else "movie"
    override = _load_poster_tmdb_overrides().get(source_id or "")

    # Jalur paling akurat: ID TMDB yang telah dicocokkan dengan tahun dan jenis konten.
    if override:
        override_media = str(override.get("media") or "")
        override_id = override.get("tmdb_id")
        override_year = override.get("year")
        source_year = _poster_title_year(title)
        if (
            override_media == media
            and isinstance(override_id, int)
            and isinstance(override_year, int)
            and source_year == str(override_year)
        ):
            poster_url = _tmdb_poster_by_id_lookup(media, override_id, override_year, token)
            if poster_url:
                return poster_url

    candidates_by_id: dict[int, tuple[float, float, int, float, str]] = {}
    for query in _poster_search_queries(title, override):
        try:
            response = requests.get(
                f"{TMDB_API_BASE}/search/{media}",
                params={
                    "query": query,
                    "include_adult": "false",
                    "language": "en-US",
                    "page": 1,
                },
                headers={"Authorization": f"Bearer {token}", "accept": "application/json"},
                timeout=12,
            )
            response.raise_for_status()
            payload = response.json()
            results = payload.get("results", []) if isinstance(payload, dict) else []
            for item in results:
                if not isinstance(item, dict):
                    continue
                poster_path = item.get("poster_path")
                tmdb_id = item.get("id")
                if (
                    not isinstance(poster_path, str)
                    or not poster_path.startswith("/")
                    or not isinstance(tmdb_id, int)
                ):
                    continue
                ranked_score, similarity = _poster_candidate_score(title, item, match_title=query)
                # Tahun cocok dapat meloloskan variasi judul; judul sangat mirip tetap boleh
                # dipakai saat data tahun sumber tidak konsisten, tetapi media tetap dibatasi.
                if similarity < 0.62:
                    continue
                date_value = str(item.get("release_date") or item.get("first_air_date") or "")
                candidate_year = date_value[:4] if len(date_value) >= 4 and date_value[:4].isdigit() else ""
                target_year = _poster_title_year(title) or ""
                exact_year = int(bool(target_year and candidate_year == target_year))
                popularity = float(item.get("popularity") or 0)
                score = (ranked_score, similarity, exact_year, popularity, poster_path)
                previous = candidates_by_id.get(tmdb_id)
                if previous is None or score[:4] > previous[:4]:
                    candidates_by_id[tmdb_id] = score
        except (requests.RequestException, ValueError, TypeError, KeyError):
            continue

    if not candidates_by_id:
        return None
    best = max(candidates_by_id.values(), key=lambda candidate: candidate[:4])
    return f"{TMDB_IMAGE_BASE}{best[4]}"

POSTER_MANIFEST_PATH = PROJECT_ROOT / "data" / "processed" / "poster_manifest.csv"


@lru_cache(maxsize=1)
def _load_poster_manifest() -> dict[str, dict[str, str]]:
    if not POSTER_MANIFEST_PATH.exists():
        return {}
    try:
        frame = pd.read_csv(POSTER_MANIFEST_PATH, dtype={"source_id": "string"})
        required = {"source_id", "poster_url", "provider", "status"}
        if not required.issubset(frame.columns):
            return {}
        return {
            str(row["source_id"]): {
                "poster_url": str(row["poster_url"]) if pd.notna(row["poster_url"]) else "",
                "provider": str(row["provider"]) if pd.notna(row["provider"]) else "",
                "status": str(row["status"]) if pd.notna(row["status"]) else "",
            }
            for _, row in frame.iterrows()
        }
    except (OSError, ValueError, pd.errors.ParserError):
        return {}


@lru_cache(maxsize=2048)
def _omdb_poster_lookup(title: str, content_type: str, api_key: str) -> str | None:
    clean_title = re.sub(
        r"\s*\((?:18|19|20)\d{2}\)\s*$",
        "",
        title.strip(),
    )
    year = _poster_title_year(title)

    base_params = {
        "apikey": api_key,
        "t": clean_title or title.strip(),
        "type": "series" if content_type == "Series" else "movie",
    }

    attempts = []
    if year:
        attempts.append({**base_params, "y": year})

    # Percobaan kedua tanpa tahun jika pencarian pertama gagal.
    attempts.append(base_params)

    for params in attempts:
        try:
            response = requests.get(
                "https://www.omdbapi.com/",
                params=params,
                timeout=12,
            )
            response.raise_for_status()
            payload = response.json()

            poster_url = (
                payload.get("Poster")
                if payload.get("Response") == "True"
                else None
            )

            if (
                isinstance(poster_url, str)
                and poster_url.startswith("https://")
                and poster_url != "N/A"
            ):
                return poster_url

        except (requests.RequestException, ValueError, TypeError, KeyError):
            continue

    return None

@app.get("/api/poster")
def poster(
    title: str = Query(min_length=1, max_length=180),
    content_type: str = Query(default="Movie"),
    source_id: str | None = Query(default=None, max_length=40),
) -> dict[str, Any]:
    if content_type not in {"Movie", "Series"}:
        raise HTTPException(status_code=400, detail="content_type harus Movie atau Series.")

    # Manifest lokal menjadi sumber pertama agar kartu tidak mengulang request eksternal.
    if source_id:
        record = _load_poster_manifest().get(source_id)
        if record and record.get("status") == "found" and record.get("poster_url"):
            return {
                "poster_url": record["poster_url"],
                "provider": record.get("provider") or "manifest",
                "source": "manifest",
                "configured": True,
            }

    tmdb_token = os.getenv("TMDB_BEARER_TOKEN", "").strip()
    omdb_key = os.getenv("OMDB_API_KEY", "").strip()
    poster_url = (
        _tmdb_poster_lookup(title.strip(), content_type, tmdb_token, source_id=source_id)
        if tmdb_token else None
    )
    provider = "TMDB" if poster_url else None
    if not poster_url and omdb_key:
        poster_url = _omdb_poster_lookup(title.strip(), content_type, omdb_key)
        provider = "OMDb" if poster_url else None
    return {
        "poster_url": poster_url,
        "provider": provider,
        "source": "live" if poster_url else "not_found",
        "configured": bool(tmdb_token or omdb_key),
    }
