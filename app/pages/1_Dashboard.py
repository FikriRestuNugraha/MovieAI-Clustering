from __future__ import annotations

import streamlit as st

from core.clustering import build_cluster_profiles, run_kmeans
from core.data import load_catalog, load_feature_matrix


st.set_page_config(page_title="MovieAI | Dashboard", page_icon="🎬", layout="wide")
st.title("MovieAI Dashboard")
st.caption(
    "Ringkasan katalog dan hasil pengelompokan film/serial menggunakan "
    "Unsupervised Learning."
)

try:
    catalog = load_catalog()
    matrix = load_feature_matrix()
    labels = run_kmeans(3)
except (FileNotFoundError, ValueError, OSError) as error:
    st.error(f"Data aplikasi belum siap: {error}")
    st.stop()

total = len(catalog)
movies = int((catalog["content_type"] == "Movie").sum())
series = int((catalog["content_type"] == "Series").sum())
clusters = len(set(labels.tolist()))

col1, col2, col3, col4 = st.columns(4)
col1.metric("Total judul", f"{total:,}".replace(",", "."))
col2.metric("Film", f"{movies:,}".replace(",", "."))
col3.metric("Serial", f"{series:,}".replace(",", "."))
col4.metric("Jumlah cluster K-Means", clusters)

left, right = st.columns(2)
with left:
    st.subheader("Komposisi katalog")
    content_counts = (
        catalog["content_type"]
        .value_counts()
        .rename_axis("Jenis konten")
        .to_frame("Jumlah")
    )
    st.bar_chart(content_counts)

with right:
    st.subheader("Distribusi cluster K-Means")
    profile = build_cluster_profiles(labels)
    st.bar_chart(profile.set_index("Cluster")[["Jumlah judul"]])

st.subheader("Profil kelompok")
st.dataframe(
    profile,
    use_container_width=True,
    hide_index=True,
    column_config={
        "Rating rata-rata": st.column_config.NumberColumn(format="%.2f"),
        "Durasi rata-rata (menit)": st.column_config.NumberColumn(format="%.1f"),
    },
)

st.info(
    "Dashboard ini menjalankan K-Means dengan K=3 dan random_state=42 "
    "sebagai ringkasan awal. Label cluster bersifat kategori, bukan peringkat kualitas."
)
st.caption(
    f"Matriks fitur tervalidasi: {matrix.shape[0]:,} observasi × "
    f"{matrix.shape[1]} fitur. Visualisasi dua dimensi dan pengaturan model "
    "tersedia pada halaman analisis."
)
