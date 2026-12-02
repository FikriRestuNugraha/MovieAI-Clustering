from __future__ import annotations

import pandas as pd
import streamlit as st

from core.clustering import evaluate_clustering, run_hierarchical, run_kmeans
from core.data import load_catalog, load_feature_matrix


st.set_page_config(
    page_title="MovieAI | Perbandingan Algoritma",
    page_icon="⚖️",
    layout="wide",
)
st.title("Perbandingan Algoritma")
st.write(
    "Bandingkan K-Means dan Hierarchical menggunakan feature matrix, "
    "jumlah cluster, dan metrik evaluasi yang sama."
)

try:
    catalog = load_catalog()
    matrix = load_feature_matrix()
except (FileNotFoundError, ValueError, OSError) as error:
    st.error(f"Data perbandingan belum siap: {error}")
    st.stop()

k = st.slider("Jumlah cluster yang dibandingkan", 2, 10, 3)
with st.spinner("Menjalankan kedua algoritma dengan konfigurasi yang sama..."):
    kmeans_labels = run_kmeans(k)
    hierarchical_labels = run_hierarchical(k)
    kmeans_metrics = evaluate_clustering(kmeans_labels)
    hierarchical_metrics = evaluate_clustering(hierarchical_labels)

comparison = pd.DataFrame(
    {
        "K-Means": kmeans_metrics,
        "Hierarchical": hierarchical_metrics,
    }
)
st.subheader("Metrik evaluasi")
st.dataframe(
    comparison,
    use_container_width=True,
    column_config={
        "K-Means": st.column_config.NumberColumn(format="%.4f"),
        "Hierarchical": st.column_config.NumberColumn(format="%.4f"),
    },
)

st.subheader("Distribusi jumlah judul")
distribution = pd.DataFrame(
    {
        "K-Means": pd.Series(kmeans_labels).value_counts().sort_index(),
        "Hierarchical": pd.Series(hierarchical_labels).value_counts().sort_index(),
    }
).fillna(0).astype(int)
distribution.index.name = "Nomor cluster"
st.bar_chart(distribution)

st.subheader("Cara membaca metrik")
st.markdown(
    "- **Silhouette Score:** nilai lebih tinggi menunjukkan pemisahan dan "
    "kekompakan cluster yang lebih baik.\n"
    "- **Davies-Bouldin Index:** nilai lebih rendah menunjukkan cluster "
    "yang relatif lebih kompak dan terpisah.\n"
    "- **Calinski-Harabasz Score:** nilai lebih tinggi menunjukkan rasio "
    "variasi antar-cluster terhadap variasi dalam-cluster yang lebih besar."
)
st.caption(
    f"Kedua algoritma memakai {len(catalog):,} observasi dan "
    f"{matrix.shape[1]} fitur dengan K={k}. Silhouette menggunakan "
    "sampel tetap maksimal 2.000 observasi; dua metrik lainnya memakai "
    "seluruh observasi."
)
