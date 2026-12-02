from __future__ import annotations

import matplotlib.pyplot as plt
import streamlit as st
from scipy.cluster.hierarchy import dendrogram

from core.clustering import (
    build_cluster_profiles,
    evaluate_clustering,
    get_dendrogram_linkage,
    get_pca_coordinates,
    run_hierarchical,
)
from core.data import load_catalog, load_feature_matrix


st.set_page_config(
    page_title="MovieAI | Hierarchical Clustering",
    page_icon="🌳",
    layout="wide",
)
st.title("Hierarchical Clustering")
st.write(
    "Pengelompokan agglomerative dengan Ward linkage dan jarak Euclidean. "
    "Seluruh observasi digunakan untuk membentuk label cluster."
)

try:
    catalog = load_catalog()
    matrix = load_feature_matrix()
except (FileNotFoundError, ValueError, OSError) as error:
    st.error(f"Data untuk Hierarchical Clustering belum siap: {error}")
    st.stop()

k = st.slider("Jumlah cluster", min_value=2, max_value=10, value=3)
with st.spinner("Menjalankan Hierarchical Clustering pada seluruh data..."):
    labels = run_hierarchical(k)
    metrics = evaluate_clustering(labels)
    profiles = build_cluster_profiles(labels)

m1, m2, m3 = st.columns(3)
m1.metric("Silhouette Score", f"{metrics['Silhouette Score']:.4f}")
m2.metric("Davies-Bouldin Index", f"{metrics['Davies-Bouldin Index']:.4f}")
m3.metric("Calinski-Harabasz Score", f"{metrics['Calinski-Harabasz Score']:,.2f}")

st.subheader("Dendrogram — Ward Linkage")
sample_size = st.select_slider(
    "Ukuran sampel untuk visualisasi dendrogram",
    options=[100, 200, 300, 500],
    value=300,
)
with st.spinner("Membentuk dendrogram dari sampel tetap..."):
    linkage_matrix, actual_sample_size = get_dendrogram_linkage(sample_size)

fig, ax = plt.subplots(figsize=(12, 6))
dendrogram(
    linkage_matrix,
    truncate_mode="lastp",
    p=30,
    show_leaf_counts=True,
    leaf_rotation=45,
    leaf_font_size=8,
    ax=ax,
)
ax.set_title("Dendrogram Ward Linkage (30 cabang terakhir)")
ax.set_xlabel("Kelompok sampel")
ax.set_ylabel("Jarak penggabungan")
ax.grid(axis="y", alpha=0.2)
st.pyplot(fig, use_container_width=True)
plt.close(fig)

st.info(
    f"Dendrogram ditampilkan dari sampel {actual_sample_size} observasi "
    "agar visual tetap terbaca. Perhitungan label Hierarchical di atas "
    "tetap menggunakan seluruh dataset."
)

st.subheader("Visualisasi hasil clustering (PCA 2D)")
coordinates = get_pca_coordinates()
fig, ax = plt.subplots(figsize=(10, 6))
scatter = ax.scatter(
    coordinates["Komponen 1"],
    coordinates["Komponen 2"],
    c=labels,
    cmap="tab10",
    s=13,
    alpha=0.65,
)
ax.set_xlabel("Komponen utama 1")
ax.set_ylabel("Komponen utama 2")
ax.set_title(f"Persebaran Hierarchical Clustering — K={k}")
ax.legend(*scatter.legend_elements(), title="Cluster")
ax.grid(alpha=0.2)
st.pyplot(fig, use_container_width=True)
plt.close(fig)

st.subheader("Profil setiap cluster")
st.dataframe(
    profiles,
    use_container_width=True,
    hide_index=True,
    column_config={
        "Rating rata-rata": st.column_config.NumberColumn(format="%.2f"),
        "Durasi rata-rata (menit)": st.column_config.NumberColumn(format="%.1f"),
    },
)
