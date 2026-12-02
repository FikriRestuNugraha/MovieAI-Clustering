from __future__ import annotations

import numpy as np
import pandas as pd
import streamlit as st
from sklearn.cluster import AgglomerativeClustering, KMeans
from sklearn.decomposition import PCA
from sklearn.metrics import (
    calinski_harabasz_score,
    davies_bouldin_score,
    silhouette_score,
)

from core.data import (
    join_catalog_with_labels,
    load_catalog,
    load_feature_matrix,
)


RANDOM_STATE = 42


def _validate_cluster_count(n_clusters: int, n_rows: int) -> None:
    if not isinstance(n_clusters, int) or not 2 <= n_clusters < n_rows:
        raise ValueError(
            f"Jumlah cluster harus antara 2 dan {n_rows - 1}."
        )


@st.cache_data(show_spinner=False)
def run_kmeans(n_clusters: int = 3) -> np.ndarray:
    """Menjalankan K-Means pada seluruh matriks fitur."""
    matrix = load_feature_matrix()
    _validate_cluster_count(n_clusters, len(matrix))
    model = KMeans(
        n_clusters=n_clusters,
        random_state=RANDOM_STATE,
        n_init=10,
    )
    return model.fit_predict(matrix.to_numpy()).astype(int)


@st.cache_data(show_spinner=False)
def run_hierarchical(n_clusters: int = 3) -> np.ndarray:
    """Menjalankan Agglomerative Hierarchical Clustering dengan Ward linkage."""
    matrix = load_feature_matrix()
    _validate_cluster_count(n_clusters, len(matrix))
    model = AgglomerativeClustering(
        n_clusters=n_clusters,
        linkage="ward",
    )
    return model.fit_predict(matrix.to_numpy()).astype(int)


def evaluate_clustering(labels: np.ndarray) -> dict[str, float]:
    """Menghitung Silhouette, Davies-Bouldin, dan Calinski-Harabasz."""
    matrix = load_feature_matrix().to_numpy()
    labels = np.asarray(labels, dtype=int)
    unique_labels = np.unique(labels)

    if len(labels) != len(matrix):
        raise ValueError("Jumlah label tidak cocok dengan jumlah observasi.")
    if len(unique_labels) < 2 or len(unique_labels) >= len(labels):
        raise ValueError("Label harus membentuk minimal dua cluster yang valid.")

    # Silhouette memakai sampel acak tetap agar halaman tetap responsif.
    silhouette_sample = min(2000, len(matrix))
    silhouette = silhouette_score(
        matrix,
        labels,
        sample_size=silhouette_sample,
        random_state=RANDOM_STATE,
    )
    return {
        "Silhouette Score": float(silhouette),
        "Davies-Bouldin Index": float(
            davies_bouldin_score(matrix, labels)
        ),
        "Calinski-Harabasz Score": float(
            calinski_harabasz_score(matrix, labels)
        ),
    }


def build_cluster_profiles(labels: np.ndarray) -> pd.DataFrame:
    """Membuat ringkasan karakteristik tiap cluster dari metadata katalog."""
    data = join_catalog_with_labels(labels, "cluster")
    profiles: list[dict[str, object]] = []

    for cluster_id, group in data.groupby("cluster", sort=True):
        genre_counts: dict[str, int] = {}
        for genre_text in group["genres"].dropna().astype(str):
            for genre in genre_text.split(";"):
                cleaned = genre.strip()
                if cleaned:
                    genre_counts[cleaned] = genre_counts.get(cleaned, 0) + 1

        top_genres = sorted(
            genre_counts.items(),
            key=lambda item: (-item[1], item[0]),
        )[:3]
        dominant_type = (
            group["content_type"].mode().iloc[0]
            if not group["content_type"].mode().empty
            else "Tidak diketahui"
        )

        profiles.append(
            {
                "Cluster": int(cluster_id),
                "Jumlah judul": int(len(group)),
                "Film": int((group["content_type"] == "Movie").sum()),
                "Serial": int((group["content_type"] == "Series").sum()),
                "Rating rata-rata": float(group["audience_rating"].mean()),
                "Durasi rata-rata (menit)": float(
                    group["duration_minutes"].mean()
                ),
                "Jenis dominan": dominant_type,
                "Genre teratas": ", ".join(
                    genre for genre, _ in top_genres
                ) or "Tidak tersedia",
            }
        )

    return pd.DataFrame(profiles)


@st.cache_data(show_spinner=False)
def get_pca_coordinates() -> pd.DataFrame:
    """Mereduksi matriks fitur menjadi dua komponen untuk visualisasi."""
    matrix = load_feature_matrix()
    pca = PCA(n_components=2, random_state=RANDOM_STATE)
    coordinates = pca.fit_transform(matrix.to_numpy())
    return pd.DataFrame(
        {
            "Komponen 1": coordinates[:, 0],
            "Komponen 2": coordinates[:, 1],
        },
        index=matrix.index,
    )


@st.cache_data(show_spinner=False)
def get_dendrogram_linkage(sample_size: int = 300) -> tuple[np.ndarray, int]:
    """Membuat linkage Ward untuk sampel representatif khusus visual dendrogram."""
    from scipy.cluster.hierarchy import linkage

    matrix = load_feature_matrix()
    sample_size = min(max(50, int(sample_size)), len(matrix))
    sample = matrix.sample(n=sample_size, random_state=RANDOM_STATE)
    linkage_matrix = linkage(
        sample.to_numpy(),
        method="ward",
        metric="euclidean",
    )
    return linkage_matrix, sample_size


def recommendation_candidates(
    source_id: str,
    labels: np.ndarray,
    limit: int = 6,
) -> pd.DataFrame:
    """Mencari judul terdekat di cluster yang sama memakai cosine similarity."""
    from sklearn.metrics.pairwise import cosine_similarity

    catalog = load_catalog()
    matrix = load_feature_matrix()
    labels = np.asarray(labels, dtype=int)

    if len(labels) != len(catalog):
        raise ValueError("Label cluster tidak cocok dengan katalog.")

    matches = np.flatnonzero(catalog["source_id"].astype(str).to_numpy() == source_id)
    if len(matches) != 1:
        raise ValueError("Judul yang dipilih tidak ditemukan secara unik.")

    target_index = int(matches[0])
    target_cluster = int(labels[target_index])
    candidate_indices = np.flatnonzero(labels == target_cluster)
    candidate_indices = candidate_indices[candidate_indices != target_index]

    if len(candidate_indices) == 0:
        return pd.DataFrame()

    all_features = matrix.to_numpy()
    similarities = cosine_similarity(
        all_features[target_index : target_index + 1],
        all_features[candidate_indices],
    )[0]

    ranked_positions = np.argsort(similarities)[::-1][:limit]
    selected_indices = candidate_indices[ranked_positions]
    result = catalog.iloc[selected_indices][
        [
            "source_id",
            "title",
            "content_type",
            "audience_rating",
            "duration_minutes",
            "genres",
            "age_rating",
        ]
    ].copy()
    # Pemetaan cosine [-1, 1] ke skala tampilan [0, 100]; ini bukan probabilitas.
    result["Skor kemiripan terstandar (%)"] = (
        (similarities[ranked_positions] + 1.0) * 50.0
    ).round(1)
    result["Cluster"] = target_cluster
    return result.reset_index(drop=True)
