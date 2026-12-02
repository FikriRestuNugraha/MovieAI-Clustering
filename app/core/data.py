from __future__ import annotations

from pathlib import Path

import numpy as np
import pandas as pd
import streamlit as st


PROJECT_ROOT = Path(__file__).resolve().parents[2]
DATASET_PATH = PROJECT_ROOT / "data" / "processed" / "movies_clean.csv"
FEATURE_MATRIX_PATH = PROJECT_ROOT / "data" / "processed" / "feature_matrix.csv"

REQUIRED_CATALOG_COLUMNS = {
    "source_id",
    "title",
    "content_type",
    "audience_rating",
    "duration_minutes",
    "genres",
    "age_rating",
}


@st.cache_data(show_spinner=False)
def load_catalog() -> pd.DataFrame:
    """Memuat katalog dan memastikan identitas serta kolom wajib valid."""
    if not DATASET_PATH.exists():
        raise FileNotFoundError(
            "Dataset katalog tidak ditemukan: data/processed/movies_clean.csv"
        )

    data = pd.read_csv(DATASET_PATH, dtype={"source_id": "string"})
    missing = REQUIRED_CATALOG_COLUMNS.difference(data.columns)
    if missing:
        raise ValueError(
            "Kolom wajib katalog tidak tersedia: "
            + ", ".join(sorted(missing))
        )

    data = data.copy()
    for column in ("source_id", "title", "content_type", "genres", "age_rating"):
        data[column] = data[column].astype("string").str.strip()

    if data["source_id"].isna().any() or data["source_id"].eq("").any():
        raise ValueError("source_id pada katalog tidak boleh kosong.")
    if data["source_id"].duplicated().any():
        raise ValueError("source_id pada katalog harus unik.")
    if data["title"].isna().any() or data["title"].eq("").any():
        raise ValueError("Judul film/serial tidak boleh kosong.")

    data["audience_rating"] = pd.to_numeric(
        data["audience_rating"], errors="coerce"
    )
    data["duration_minutes"] = pd.to_numeric(
        data["duration_minutes"], errors="coerce"
    )
    if data[["audience_rating", "duration_minutes"]].isna().any().any():
        raise ValueError(
            "Rating atau durasi memiliki nilai yang tidak dapat dibaca sebagai angka."
        )

    allowed_types = {"Movie", "Series"}
    actual_types = set(data["content_type"].dropna().unique())
    if not actual_types.issubset(allowed_types):
        raise ValueError(
            "content_type harus menggunakan nilai Movie atau Series. "
            f"Ditemukan: {sorted(actual_types)}"
        )

    return data.reset_index(drop=True)


@st.cache_data(show_spinner=False)
def load_feature_matrix() -> pd.DataFrame:
    """Memuat matriks fitur dan menyelaraskan urutannya dengan katalog."""
    if not FEATURE_MATRIX_PATH.exists():
        raise FileNotFoundError(
            "Matriks fitur tidak ditemukan: data/processed/feature_matrix.csv. "
            "Integrasikan artefak preprocessing terlebih dahulu."
        )

    catalog = load_catalog()
    matrix = pd.read_csv(
        FEATURE_MATRIX_PATH,
        dtype={"source_id": "string"},
    )

    if "source_id" not in matrix.columns:
        raise ValueError("feature_matrix.csv harus memiliki kolom source_id.")
    if matrix["source_id"].isna().any() or matrix["source_id"].eq("").any():
        raise ValueError("source_id pada matriks fitur tidak boleh kosong.")
    if matrix["source_id"].duplicated().any():
        raise ValueError("source_id pada matriks fitur harus unik.")

    catalog_ids = set(catalog["source_id"].astype(str))
    matrix_ids = set(matrix["source_id"].astype(str))
    missing_ids = catalog_ids - matrix_ids
    extra_ids = matrix_ids - catalog_ids
    if missing_ids or extra_ids:
        raise ValueError(
            "ID katalog dan matriks fitur tidak cocok. "
            f"ID hilang: {len(missing_ids)}, ID tambahan: {len(extra_ids)}."
        )

    feature_names = [column for column in matrix.columns if column != "source_id"]
    if not feature_names:
        raise ValueError("Matriks fitur tidak memiliki kolom fitur.")

    numeric = matrix[feature_names].apply(pd.to_numeric, errors="coerce")
    values = numeric.to_numpy(dtype=float)
    if not np.isfinite(values).all():
        raise ValueError(
            "Matriks fitur mengandung missing value atau angka tidak finite."
        )

    numeric.index = matrix["source_id"].astype(str)
    ordered_ids = catalog["source_id"].astype(str).tolist()
    numeric = numeric.loc[ordered_ids]
    numeric.index.name = "source_id"
    return numeric


def join_catalog_with_labels(
    labels: np.ndarray | list[int],
    label_name: str = "cluster",
) -> pd.DataFrame:
    """Menggabungkan label hasil model dengan metadata berdasarkan urutan ID tervalidasi."""
    catalog = load_catalog()
    if len(labels) != len(catalog):
        raise ValueError(
            "Jumlah label clustering tidak sama dengan jumlah baris katalog."
        )
    result = catalog.copy()
    result[label_name] = np.asarray(labels, dtype=int)
    return result
