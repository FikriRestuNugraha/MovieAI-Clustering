from __future__ import annotations

import matplotlib.pyplot as plt
import pandas as pd
import streamlit as st

from core.clustering import (
    build_cluster_profiles,
    evaluate_clustering,
    get_pca_coordinates,
    run_kmeans,
)
from core.data import load_catalog, load_feature_matrix


st.set_page_config(page_title="MovieAI | K-Means", page_icon="🎯", layout="wide")
st.title("K-Means Clustering")
st.write(
    "Kelompokkan film dan serial berdasarkan matriks fitur hasil preprocessing. "
    "Nomor cluster adalah label kelompok, bukan peringkat kualitas."
)

try:
    catalog = load_catalog()
    matrix = load_feature_matrix()
except (FileNotFoundError, ValueError, OSError) as error:
    st.error(f"Data untuk K-Means belum siap: {error}")
    st.stop()

k = st.slider("Jumlah cluster (K)", min_value=2, max_value=10, value=3)
with st.spinner("Menjalankan K-Means pada seluruh data..."):
    labels = run_kmeans(k)
    metrics = evaluate_clustering(labels)
    profiles = build_cluster_profiles(labels)

m1, m2, m3 = st.columns(3)
m1.metric("Silhouette Score", f"{metrics['Silhouette Score']:.4f}")
m2.metric("Davies-Bouldin Index", f"{metrics['Davies-Bouldin Index']:.4f}")
m3.metric("Calinski-Harabasz Score", f"{metrics['Calinski-Harabasz Score']:,.2f}")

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
ax.set_title(f"Persebaran K-Means — K={k}")
legend = ax.legend(
    *scatter.legend_elements(),
    title="Cluster",
    loc="best",
)
ax.add_artist(legend)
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

st.subheader("Analisis pola kelompok")
for row in profiles.to_dict(orient="records"):
    st.markdown(
        f"**Cluster {row['Cluster']}:** berisi {row['Jumlah judul']:,} judul, "
        f"didominasi {row['Jenis dominan']}, dengan rating rata-rata "
        f"{row['Rating rata-rata']:.2f}/10 dan durasi rata-rata "
        f"{row['Durasi rata-rata (menit)']:.1f} menit. "
        f"Genre teratas: {row['Genre teratas']}."
    )

st.caption(
    "Silhouette Score dihitung menggunakan sampel tetap maksimal 2.000 judul "
    "untuk menjaga waktu respons. Davies-Bouldin dan Calinski-Harabasz "
    "dihitung menggunakan seluruh observasi."
)
