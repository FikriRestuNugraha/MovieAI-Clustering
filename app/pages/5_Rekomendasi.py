from __future__ import annotations

import streamlit as st

from core.clustering import (
    recommendation_candidates,
    run_hierarchical,
    run_kmeans,
)
from core.data import load_catalog


st.set_page_config(
    page_title="MovieAI | Rekomendasi",
    page_icon="✨",
    layout="wide",
)
st.title("Rekomendasi Film dan Serial")
st.write(
    "Temukan judul lain dalam cluster yang sama, lalu urutkan kandidat "
    "berdasarkan kemiripan vektor fitur hasil preprocessing."
)

try:
    catalog = load_catalog()
except (FileNotFoundError, ValueError, OSError) as error:
    st.error(f"Katalog belum siap: {error}")
    st.stop()

query = st.text_input(
    "Cari judul",
    placeholder="Contoh: The Dark Knight",
    max_chars=100,
)
if len(query.strip()) < 2:
    st.info("Masukkan minimal dua karakter untuk mencari judul.")
    st.stop()

normalized = query.casefold().strip()
matches = catalog[
    catalog["title"].astype(str).str.casefold().str.contains(
        normalized,
        regex=False,
        na=False,
    )
].head(30)

if matches.empty:
    st.warning("Judul tidak ditemukan. Coba kata kunci yang berbeda.")
    st.stop()

selected_id = st.selectbox(
    "Pilih judul",
    options=matches["source_id"].astype(str).tolist(),
    format_func=lambda source_id: (
        matches.loc[
            matches["source_id"].astype(str) == source_id, "title"
        ].iloc[0]
        + f" · {source_id}"
    ),
)

algorithm = st.radio(
    "Dasar pengelompokan",
    options=["K-Means", "Hierarchical"],
    horizontal=True,
)
k = st.slider("Jumlah cluster", 2, 10, 3)

with st.spinner("Mencari judul dengan karakteristik serupa..."):
    labels = (
        run_kmeans(k)
        if algorithm == "K-Means"
        else run_hierarchical(k)
    )
    recommendations = recommendation_candidates(
        selected_id,
        labels,
        limit=8,
    )

selected = catalog.loc[
    catalog["source_id"].astype(str) == selected_id
].iloc[0]
st.subheader(str(selected["title"]))
st.caption(
    f"{selected['content_type']} · Rating {selected['audience_rating']:.1f}/10 · "
    f"{selected['duration_minutes']:.0f} menit"
)
st.write(f"Genre: {selected['genres']}")
st.write(f"Klasifikasi usia: {selected['age_rating']}")

if recommendations.empty:
    st.info("Belum ditemukan judul lain pada cluster yang sama.")
else:
    st.subheader("Rekomendasi dalam cluster yang sama")
    st.dataframe(
        recommendations,
        width="stretch",
        hide_index=True,
        column_config={
            "Skor kemiripan terstandar (%)": st.column_config.ProgressColumn(
                format="%.1f%%",
                min_value=0,
                max_value=100,
            ),
            "audience_rating": st.column_config.NumberColumn(
                label="Rating penonton",
                format="%.1f",
            ),
        },
    )

st.caption(
    "Rekomendasi dibatasi ke cluster yang sama dan diurutkan dengan cosine "
    "similarity pada feature matrix. Nilai kemiripan adalah ukuran matematis "
    "atas fitur yang digunakan, bukan penilaian kualitas atau jaminan selera pengguna."
)
