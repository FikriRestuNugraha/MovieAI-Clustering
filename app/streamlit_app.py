from __future__ import annotations

from difflib import SequenceMatcher
from pathlib import Path
import re
import unicodedata

import pandas as pd
import streamlit as st
from PIL import Image, UnidentifiedImageError


ROOT = Path(__file__).resolve().parents[1]
DATASET_PATH = ROOT / "data" / "processed" / "movies_clean.csv"
KMEANS_PATH = ROOT / "results" / "kmeans_results.csv"
REQUIRED_COLUMNS = {
    "source_id",
    "title",
    "content_type",
    "audience_rating",
    "duration_minutes",
    "genres",
    "age_rating",
}


st.set_page_config(
    page_title="MovieAI | Cari lewat Poster",
    page_icon="🎬",
    layout="wide",
)


@st.cache_data(show_spinner=False)
def load_catalog(csv_path: str) -> pd.DataFrame:
    """Memuat katalog film/serial dan memastikan kolom penting tersedia."""
    data = pd.read_csv(csv_path, dtype={"source_id": "string"})

    missing = REQUIRED_COLUMNS.difference(data.columns)
    if missing:
        raise ValueError(
            "Kolom wajib tidak ditemukan pada dataset: "
            + ", ".join(sorted(missing))
        )

    data = data.copy()
    data["source_id"] = data["source_id"].astype("string").str.strip()
    data["title"] = data["title"].astype("string").str.strip()

    if data["source_id"].isna().any() or data["source_id"].duplicated().any():
        raise ValueError("source_id kosong atau tidak unik pada dataset.")

    if data["title"].isna().any():
        raise ValueError("Ada judul kosong pada dataset.")

    return data


@st.cache_data(show_spinner=False)
def load_kmeans_labels(csv_path: str) -> pd.DataFrame | None:
    """Memuat label K-Means jika artefaknya sudah tersedia."""
    path = Path(csv_path)
    if not path.exists():
        return None

    labels = pd.read_csv(path, dtype={"source_id": "string"})
    expected = {"source_id", "cluster_kmeans"}
    if not expected.issubset(labels.columns):
        raise ValueError(
            "Format results/kmeans_results.csv harus memiliki "
            "'source_id' dan 'cluster_kmeans'."
        )

    labels = labels[["source_id", "cluster_kmeans"]].copy()
    labels["source_id"] = labels["source_id"].astype("string").str.strip()

    if labels["source_id"].isna().any() or labels["source_id"].duplicated().any():
        raise ValueError("source_id pada hasil K-Means kosong atau tidak unik.")

    return labels


def normalize_text(value: str) -> str:
    """Menormalkan judul agar pencarian tidak sensitif kapital/tanda baca."""
    value = unicodedata.normalize("NFKD", str(value))
    value = "".join(char for char in value if not unicodedata.combining(char))
    value = value.casefold()
    value = re.sub(r"\(\s*\d{4}\s*\)", " ", value)
    value = re.sub(r"[^a-z0-9]+", " ", value)
    return " ".join(value.split())


def find_matches(
    query: str,
    catalog: pd.DataFrame,
    limit: int = 8,
) -> pd.DataFrame:
    """Mencari kandidat judul lokal dengan exact/substring/fuzzy matching."""
    normalized_query = normalize_text(query)
    if len(normalized_query) < 2:
        return pd.DataFrame(columns=["source_id", "title", "score"])

    results: list[dict[str, object]] = []

    for row in catalog[["source_id", "title"]].itertuples(index=False):
        normalized_title = normalize_text(row.title)

        if normalized_query == normalized_title:
            score = 1.0
        elif normalized_query in normalized_title:
            score = 0.96
        else:
            score = SequenceMatcher(
                None, normalized_query, normalized_title
            ).ratio()

        if score >= 0.38:
            results.append(
                {
                    "source_id": str(row.source_id),
                    "title": str(row.title),
                    "score": score,
                }
            )

    if not results:
        return pd.DataFrame(columns=["source_id", "title", "score"])

    return (
        pd.DataFrame(results)
        .sort_values(["score", "title"], ascending=[False, True])
        .head(limit)
        .reset_index(drop=True)
    )


def format_number(value: object, digits: int = 1) -> str:
    try:
        number = float(value)
    except (TypeError, ValueError):
        return "Tidak tersedia"

    if pd.isna(number):
        return "Tidak tersedia"

    if number.is_integer():
        return f"{int(number):,}".replace(",", ".")

    return f"{number:,.{digits}f}".replace(",", "X").replace(".", ",").replace("X", ".")


def main() -> None:
    st.title("🎬 MovieAI")
    st.subheader("Temukan informasi film dan serial melalui poster")
    st.write(
        "Unggah poster, masukkan judul yang terbaca, lalu pilih hasil "
        "pencocokan dari dataset MovieAI."
    )

    if not DATASET_PATH.exists():
        st.error(
            "Dataset belum ditemukan. Jalankan notebook "
            "notebooks/01_data_understanding.ipynb terlebih dahulu agar "
            "data/processed/movies_clean.csv tersedia."
        )
        st.stop()

    try:
        catalog = load_catalog(str(DATASET_PATH))
        labels = load_kmeans_labels(str(KMEANS_PATH))
    except (OSError, ValueError, pd.errors.ParserError) as error:
        st.error(f"Gagal memuat data MovieAI: {error}")
        st.stop()

    with st.sidebar:
        st.header("Status Katalog")
        st.metric("Jumlah judul", format_number(len(catalog), digits=0))
        st.metric(
            "Film",
            format_number((catalog["content_type"] == "Movie").sum(), digits=0),
        )
        st.metric(
            "Serial",
            format_number((catalog["content_type"] == "Series").sum(), digits=0),
        )
        st.divider()
        st.caption("Sumber informasi: dataset bersih MovieAI.")
        st.caption(
            "Poster yang diunggah pada versi ini hanya digunakan selama sesi "
            "dan tidak disimpan ke repositori."
        )

    upload_col, search_col = st.columns([0.9, 1.1], gap="large")

    with upload_col:
        st.markdown("#### 1. Unggah poster")
        uploaded_poster = st.file_uploader(
            "Pilih poster film atau serial",
            type=["jpg", "jpeg", "png"],
            accept_multiple_files=False,
            help="Gunakan gambar JPG atau PNG. Maksimum 10 MB.",
        )

        if uploaded_poster is not None:
            if uploaded_poster.size > 10 * 1024 * 1024:
                st.error("Ukuran poster melebihi batas 10 MB.")
                uploaded_poster = None
            else:
                try:
                    image = Image.open(uploaded_poster)
                    image.verify()
                    uploaded_poster.seek(0)
                    st.image(
                        uploaded_poster,
                        caption="Poster yang diunggah",
                        use_container_width=True,
                    )
                except (UnidentifiedImageError, OSError):
                    st.error("File tidak dapat dibaca sebagai gambar yang valid.")
                    uploaded_poster = None
        else:
            st.info("Poster akan ditampilkan di sini setelah diunggah.")

    with search_col:
        st.markdown("#### 2. Cocokkan judul dengan katalog")
        st.caption(
            "Versi awal meminta konfirmasi judul secara manual agar sistem "
            "tidak salah mengidentifikasi poster."
        )
        query = st.text_input(
            "Judul film/serial pada poster",
            placeholder="Contoh: Dune",
            key="poster_title_query",
        )

        matches = find_matches(query, catalog) if len(query.strip()) >= 2 else pd.DataFrame()

        if len(query.strip()) == 1:
            st.info("Masukkan minimal dua karakter untuk mencari judul.")
        elif len(query.strip()) >= 2 and matches.empty:
            st.warning(
                "Judul belum ditemukan pada dataset MovieAI. "
                "Periksa ejaan atau pastikan judul tersedia di katalog."
            )
        elif not matches.empty:
            st.success(f"Ditemukan {len(matches)} kandidat judul.")
            options = matches["source_id"].astype(str).tolist()
            title_by_id = dict(
                zip(matches["source_id"].astype(str), matches["title"].astype(str))
            )
            selected_id = st.selectbox(
                "Pilih judul yang paling sesuai",
                options=options,
                format_func=lambda source_id: title_by_id[source_id],
            )

            selected_rows = catalog.loc[
                catalog["source_id"].astype(str) == selected_id
            ]
            if selected_rows.empty:
                st.error("Data judul terpilih tidak ditemukan.")
            else:
                selected = selected_rows.iloc[0]
                st.divider()
                st.markdown("#### 3. Informasi dari dataset")

                st.markdown(f"### {selected['title']}")
                meta_col1, meta_col2 = st.columns(2)
                meta_col1.metric("Jenis konten", str(selected["content_type"]))
                meta_col2.metric(
                    "Rating penonton",
                    f"{format_number(selected['audience_rating'])}/10",
                )

                detail_col1, detail_col2 = st.columns(2)
                detail_col1.metric(
                    "Durasi (menit)",
                    format_number(selected["duration_minutes"]),
                )
                detail_col2.metric("Klasifikasi usia", str(selected["age_rating"]))

                st.markdown("**Genre**")
                st.write(str(selected["genres"]).replace("; ", " · "))

                if labels is not None:
                    joined = labels.loc[
                        labels["source_id"].astype(str) == selected_id
                    ]
                    if not joined.empty and pd.notna(
                        joined.iloc[0]["cluster_kmeans"]
                    ):
                        cluster_id = int(joined.iloc[0]["cluster_kmeans"])
                        st.metric("Hasil K-Means", f"Cluster {cluster_id}")
                        st.caption(
                            "Nomor cluster adalah label keluaran model, "
                            "bukan peringkat kualitas film."
                        )
                    else:
                        st.info(
                            "Label K-Means untuk judul ini belum tersedia."
                        )
                else:
                    st.info(
                        "Hasil K-Means akan tampil setelah "
                        "results/kmeans_results.csv tersedia."
                    )

                st.caption(f"ID katalog: {selected_id}")

    st.divider()
    st.caption(
        "Catatan versi awal: poster belum dikenali otomatis. Pengguna "
        "mengunggah poster dan mengonfirmasi judul yang cocok dengan katalog. "
        "Pengenalan judul otomatis (OCR/vision) dan penyimpanan poster permanen "
        "disiapkan sebagai pengembangan berikutnya."
    )


if __name__ == "__main__":
    main()
