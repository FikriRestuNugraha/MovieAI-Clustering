from __future__ import annotations

from difflib import SequenceMatcher
from pathlib import Path
import os
import re
import unicodedata

import pandas as pd
import requests
import streamlit as st


ROOT = Path(__file__).resolve().parents[1]
DATASET_PATH = ROOT / "data" / "processed" / "movies_clean.csv"
KMEANS_PATH = ROOT / "results" / "kmeans_results.csv"

TMDB_API_BASE = "https://api.themoviedb.org/3"
TMDB_IMAGE_FALLBACK = "https://image.tmdb.org/t/p/"
TMDB_LOGO_URL = (
    "https://www.themoviedb.org/assets/2/v4/logos/v2/"
    "blue_long_2-9665a76b1ae401a510ec1e0ca40ddcb3b0cfe45f1d51b77a308fea0845885648.svg"
)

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
    page_title="MovieAI | Pencarian Film dan Serial",
    page_icon="🎬",
    layout="wide",
)


@st.cache_data(show_spinner=False)
def load_catalog(csv_path: str) -> pd.DataFrame:
    """Memuat katalog MovieAI dan memvalidasi kolom/identitasnya."""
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
    data["content_type"] = data["content_type"].astype("string").str.strip()

    if (
        data["source_id"].isna().any()
        or data["source_id"].eq("").any()
        or data["source_id"].duplicated().any()
    ):
        raise ValueError("source_id kosong atau tidak unik pada dataset.")
    if data["title"].isna().any() or data["title"].eq("").any():
        raise ValueError("Ada judul kosong pada dataset.")

    return data


@st.cache_data(show_spinner=False)
def load_kmeans_labels(csv_path: str) -> pd.DataFrame | None:
    """Memuat label K-Means dan memvalidasi struktur hasilnya."""
    path = Path(csv_path)
    if not path.exists():
        return None

    labels = pd.read_csv(path, dtype={"source_id": "string"})
    expected = {"source_id", "cluster_kmeans"}
    if not expected.issubset(labels.columns):
        raise ValueError(
            "Format results/kmeans_results.csv harus memiliki "
            "kolom source_id dan cluster_kmeans."
        )

    labels = labels[["source_id", "cluster_kmeans"]].copy()
    labels["source_id"] = labels["source_id"].astype("string").str.strip()

    if (
        labels["source_id"].isna().any()
        or labels["source_id"].eq("").any()
        or labels["source_id"].duplicated().any()
    ):
        raise ValueError("source_id pada hasil K-Means kosong atau tidak unik.")

    cluster_values = pd.to_numeric(labels["cluster_kmeans"], errors="coerce")
    if (
        cluster_values.isna().any()
        or cluster_values.mod(1).ne(0).any()
        or cluster_values.lt(0).any()
    ):
        raise ValueError(
            "cluster_kmeans harus berisi bilangan bulat nol atau lebih "
            "dan tidak boleh kosong."
        )
    labels["cluster_kmeans"] = cluster_values.astype("int64")

    return labels


def validate_label_alignment(
    catalog: pd.DataFrame,
    labels: pd.DataFrame | None,
) -> None:
    """Memastikan setiap source_id katalog memiliki tepat satu label K-Means."""
    if labels is None:
        return

    catalog_ids = set(catalog["source_id"].astype(str))
    label_ids = set(labels["source_id"].astype(str))
    missing_ids = sorted(catalog_ids - label_ids)
    extra_ids = sorted(label_ids - catalog_ids)

    if missing_ids or extra_ids:
        details = []
        if missing_ids:
            details.append(
                f"{len(missing_ids)} ID katalog belum memiliki label "
                f"(contoh: {', '.join(missing_ids[:5])})"
            )
        if extra_ids:
            details.append(
                f"{len(extra_ids)} ID label tidak ditemukan di katalog "
                f"(contoh: {', '.join(extra_ids[:5])})"
            )
        raise ValueError(
            "ID dataset dan hasil K-Means tidak cocok: " + "; ".join(details)
        )


def normalize_text(value: str) -> str:
    """Normalisasi judul untuk pencarian yang tidak sensitif kapital/tanda baca."""
    value = unicodedata.normalize("NFKD", str(value))
    value = "".join(char for char in value if not unicodedata.combining(char))
    value = value.casefold()
    value = re.sub(r"\(\s*(?:19|20)\d{2}\s*\)", " ", value)
    value = re.sub(r"\[\s*(?:19|20)\d{2}\s*\]", " ", value)
    value = re.sub(r"[^a-z0-9]+", " ", value)
    return " ".join(value.split())


def extract_year(title: str) -> str | None:
    """Mengambil tahun empat digit dari judul katalog bila tersedia."""
    match = re.search(r"(?<!\d)((?:19|20)\d{2})(?!\d)", str(title))
    return match.group(1) if match else None


def clean_title_for_tmdb(title: str) -> str:
    """Menghapus tahun di ujung judul sebelum dikirim ke pencarian TMDB."""
    cleaned = re.sub(
        r"\s*[\(\[]?\s*(?:19|20)\d{2}\s*[\)\]]?\s*$",
        "",
        str(title),
    )
    return cleaned.strip() or str(title).strip()


def find_matches(query: str, catalog: pd.DataFrame, limit: int = 10) -> pd.DataFrame:
    """Mencari kandidat di dataset lokal dengan exact, substring, dan fuzzy matching."""
    normalized_query = normalize_text(query)
    if len(normalized_query) < 2:
        return pd.DataFrame(columns=["source_id", "title", "score"])

    results: list[dict[str, object]] = []
    for row in catalog[["source_id", "title"]].itertuples(index=False):
        normalized_title = normalize_text(str(row.title))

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


def get_tmdb_token() -> str:
    """Membaca token dari environment atau Streamlit secrets, bukan dari kode."""
    token = os.getenv("TMDB_BEARER_TOKEN", "").strip()
    if token:
        return token

    try:
        token = str(st.secrets.get("TMDB_BEARER_TOKEN", "")).strip()
        if token:
            return token
        tmdb_settings = st.secrets.get("tmdb", {})
        if hasattr(tmdb_settings, "get"):
            return str(tmdb_settings.get("read_access_token", "")).strip()
    except Exception:
        # Secrets file memang opsional; halaman katalog tetap bisa digunakan.
        return ""

    return ""


@st.cache_data(ttl=3600, show_spinner=False)
def search_tmdb(
    title: str,
    content_type: str,
    bearer_token: str,
) -> tuple[list[dict], str | None]:
    """Mencari kandidat poster TMDB sesuai jenis konten Movie atau Series."""
    endpoint = "movie" if content_type.casefold() == "movie" else "tv"
    url = f"{TMDB_API_BASE}/search/{endpoint}"
    headers = {
        "Authorization": f"Bearer {bearer_token}",
        "accept": "application/json",
    }
    params = {
        "query": title,
        "language": "en-US",
        "include_adult": "false",
        "page": 1,
    }

    try:
        response = requests.get(url, headers=headers, params=params, timeout=15)
        if response.status_code == 401:
            return [], (
                "Token TMDB ditolak. Periksa kembali API Read Access Token "
                "pada file .streamlit/secrets.toml."
            )
        if response.status_code == 403:
            return [], "Akses TMDB ditolak. Periksa status API dan izin akun TMDB."
        if response.status_code == 429:
            return [], "Batas permintaan TMDB tercapai. Coba kembali beberapa saat lagi."
        response.raise_for_status()

        payload = response.json()
        results = payload.get("results", [])
        return [item for item in results if isinstance(item, dict)], None
    except requests.Timeout:
        return [], "Permintaan ke TMDB melewati batas waktu. Coba kembali."
    except requests.RequestException:
        return [], "TMDB tidak dapat dihubungi. Periksa koneksi internet."
    except (ValueError, TypeError):
        return [], "Respons TMDB tidak dapat dibaca."


@st.cache_data(ttl=86400, show_spinner=False)
def load_tmdb_image_config(
    bearer_token: str,
) -> tuple[str, list[str]]:
    """Mengambil konfigurasi resmi ukuran gambar TMDB."""
    headers = {
        "Authorization": f"Bearer {bearer_token}",
        "accept": "application/json",
    }
    try:
        response = requests.get(
            f"{TMDB_API_BASE}/configuration",
            headers=headers,
            timeout=12,
        )
        response.raise_for_status()
        images = response.json().get("images", {})
        base_url = images.get("secure_base_url") or TMDB_IMAGE_FALLBACK
        poster_sizes = images.get("poster_sizes") or ["w500"]
        return str(base_url), [str(size) for size in poster_sizes]
    except (requests.RequestException, ValueError, TypeError):
        # Fallback w500 juga merupakan pola URL pada dokumentasi resmi TMDB.
        return TMDB_IMAGE_FALLBACK, ["w500"]


def rank_tmdb_results(
    results: list[dict],
    catalog_title: str,
) -> list[dict]:
    """Mengurutkan hasil TMDB berdasarkan kemiripan judul dan kecocokan tahun."""
    target_title = normalize_text(clean_title_for_tmdb(catalog_title))
    target_year = extract_year(catalog_title)
    ranked: list[dict] = []

    for item in results:
        result_title = str(item.get("title") or item.get("name") or "").strip()
        if not result_title:
            continue

        similarity = SequenceMatcher(
            None,
            target_title,
            normalize_text(result_title),
        ).ratio()

        date_value = str(
            item.get("release_date") or item.get("first_air_date") or ""
        )
        result_year = date_value[:4] if len(date_value) >= 4 else None
        year_match = bool(target_year and result_year == target_year)

        score = similarity
        if target_year and result_year:
            score += 0.20 if year_match else -0.08

        ranked_item = dict(item)
        ranked_item["_movieai_similarity"] = similarity
        ranked_item["_movieai_score"] = score
        ranked_item["_movieai_year_match"] = year_match
        ranked.append(ranked_item)

    return sorted(
        ranked,
        key=lambda item: (
            item["_movieai_score"],
            float(item.get("popularity") or 0),
        ),
        reverse=True,
    )


def choose_tmdb_automatically(ranked: list[dict], catalog_title: str) -> dict | None:
    """Memilih poster otomatis hanya jika kecocokannya cukup meyakinkan."""
    if not ranked:
        return None

    best = ranked[0]
    similarity = float(best["_movieai_similarity"])
    target_year = extract_year(catalog_title)

    if target_year and best["_movieai_year_match"] and similarity >= 0.78:
        return best

    if similarity >= 0.94:
        if len(ranked) == 1:
            return best
        second_similarity = float(ranked[1]["_movieai_similarity"])
        if similarity - second_similarity >= 0.10:
            return best

    return None


def build_poster_url(
    poster_path: str | None,
    base_url: str,
    poster_sizes: list[str],
) -> str | None:
    if not poster_path:
        return None

    image_size = "w500" if "w500" in poster_sizes else poster_sizes[-1]
    return f"{base_url.rstrip('/')}/{image_size}{poster_path}"


def format_tmdb_option(item: dict) -> str:
    name = item.get("title") or item.get("name") or "Judul tidak diketahui"
    date_value = str(item.get("release_date") or item.get("first_air_date") or "")
    year = date_value[:4] if len(date_value) >= 4 else "Tahun tidak tersedia"
    return f"{name} ({year}) · TMDB ID {item.get('id', '-')}"


def format_number(value: object, digits: int = 1) -> str:
    try:
        number = float(value)
    except (TypeError, ValueError):
        return "Tidak tersedia"

    if pd.isna(number):
        return "Tidak tersedia"

    if number.is_integer():
        return f"{int(number):,}".replace(",", ".")

    return (
        f"{number:,.{digits}f}"
        .replace(",", "X")
        .replace(".", ",")
        .replace("X", ".")
    )


def render_tmdb_poster(selected: pd.Series, token: str) -> None:
    """Menemukan poster TMDB untuk judul katalog yang sudah dipilih."""
    tmdb_query = clean_title_for_tmdb(str(selected["title"]))
    with st.spinner("Mencari poster di TMDB..."):
        results, error = search_tmdb(
            tmdb_query,
            str(selected["content_type"]),
            token,
        )

    if error:
        st.warning(error)
        return

    ranked = rank_tmdb_results(results, str(selected["title"]))
    if not ranked:
        st.info("TMDB belum menyediakan poster untuk judul ini.")
        return

    chosen = choose_tmdb_automatically(ranked, str(selected["title"]))
    if chosen is None:
        st.info(
            "Ditemukan beberapa judul yang mirip di TMDB. "
            "Pilih hasil yang sesuai agar poster tidak salah."
        )
        options = {
            str(item.get("id")): item
            for item in ranked[:6]
            if item.get("id") is not None
        }
        if not options:
            st.info("Tidak ada kandidat poster yang dapat dipilih.")
            return

        selected_tmdb_id = st.selectbox(
            "Konfirmasi poster dari TMDB",
            options=list(options.keys()),
            format_func=lambda value: format_tmdb_option(options[value]),
            key=f"tmdb_choice_{selected['source_id']}",
        )
        chosen = options[selected_tmdb_id]

    if not chosen.get("poster_path"):
        st.info("Judul ditemukan di TMDB, tetapi poster belum tersedia.")
        return

    base_url, poster_sizes = load_tmdb_image_config(token)
    poster_url = build_poster_url(
        str(chosen["poster_path"]),
        base_url,
        poster_sizes,
    )

    if poster_url:
        st.image(
            poster_url,
            caption="Poster dari TMDB",
            width=320,
        )
        tmdb_id = chosen.get("id")
        if tmdb_id:
            media_type = (
                "movie"
                if str(selected["content_type"]).casefold() == "movie"
                else "tv"
            )
            st.markdown(
                f"[Lihat halaman judul di TMDB]"
                f"(https://www.themoviedb.org/{media_type}/{tmdb_id})"
            )


def main() -> None:
    st.title("🎬 MovieAI")
    st.subheader("Temukan film dan serial melalui pencarian judul")
    st.write(
        "Ketik judul film atau serial. MovieAI akan mencocokkannya dengan "
        "katalog penelitian, menampilkan poster, metadata, dan hasil clustering."
    )

    if not DATASET_PATH.exists():
        st.error(
            "Dataset tidak ditemukan. Pastikan "
            "data/processed/movies_clean.csv tersedia di root repositori."
        )
        st.stop()

    try:
        catalog = load_catalog(str(DATASET_PATH))
        labels = load_kmeans_labels(str(KMEANS_PATH))
        validate_label_alignment(catalog, labels)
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
        st.caption("Metadata dan hasil clustering berasal dari dataset MovieAI.")
        st.caption("Poster diambil secara terpisah dari TMDB.")

    query = st.text_input(
        "Cari judul film atau serial",
        placeholder="Contoh: The Avengers, Dune, Breaking Bad",
        max_chars=100,
        key="catalog_search",
    )

    if len(query.strip()) < 2:
        st.info("Ketik minimal dua karakter untuk mulai mencari di katalog MovieAI.")
        matches = pd.DataFrame()
    else:
        matches = find_matches(query.strip(), catalog)

    if not matches.empty:
        st.success(f"Ditemukan {len(matches)} kandidat di katalog MovieAI.")
        options = matches["source_id"].astype(str).tolist()
        title_by_id = {
            str(row.source_id): str(row.title)
            for row in matches[["source_id", "title"]].itertuples(index=False)
        }

        selected_id = st.selectbox(
            "Pilih judul yang paling sesuai",
            options=options,
            format_func=lambda source_id: (
                f"{title_by_id[source_id]} · {source_id}"
            ),
            key="catalog_result",
        )

        selected_rows = catalog.loc[
            catalog["source_id"].astype(str) == selected_id
        ]
        if selected_rows.empty:
            st.error("Data judul terpilih tidak ditemukan pada katalog.")
            return

        selected = selected_rows.iloc[0]
        st.divider()

        poster_col, info_col = st.columns([0.8, 1.4], gap="large")
        with poster_col:
            token = get_tmdb_token()
            if token:
                render_tmdb_poster(selected, token)
            else:
                st.info(
                    "Poster otomatis belum aktif. Tambahkan TMDB API Read "
                    "Access Token ke .streamlit/secrets.toml untuk mengaktifkan "
                    "pencarian poster."
                )

        with info_col:
            st.markdown(f"## {selected['title']}")
            content_type = str(selected["content_type"])
            st.caption(
                "Film" if content_type.casefold() == "movie" else "Serial"
            )

            meta_col1, meta_col2 = st.columns(2)
            meta_col1.metric(
                "Rating penonton",
                f"{format_number(selected['audience_rating'])}/10",
            )
            meta_col2.metric(
                "Durasi",
                f"{format_number(selected['duration_minutes'])} menit",
            )

            detail_col1, detail_col2 = st.columns(2)
            detail_col1.metric(
                "Klasifikasi usia",
                str(selected["age_rating"]),
            )
            detail_col2.metric(
                "Jenis konten",
                content_type,
            )

            st.markdown("**Genre**")
            genres = str(selected["genres"])
            st.write(genres.replace("; ", " · "))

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
                    st.info("Label K-Means untuk judul ini belum tersedia.")
            else:
                st.warning(
                    "File results/kmeans_results.csv belum tersedia."
                )

            st.caption(f"ID katalog MovieAI: {selected_id}")
    elif len(query.strip()) >= 2:
        st.warning(
            "Judul belum ditemukan pada dataset MovieAI. "
            "Periksa ejaan atau coba variasi judul lainnya."
        )

    st.divider()
    with st.expander("Tentang & kredit sumber poster"):
        st.image(TMDB_LOGO_URL, width=150)
        st.markdown(
            "Poster disediakan melalui The Movie Database (TMDB). "
            "[Kunjungi TMDB](https://www.themoviedb.org)."
        )
        st.caption(
            "Poster hanya digunakan sebagai elemen visual. Poster dan data TMDB "
            "tidak dimasukkan ke matriks fitur K-Means atau Hierarchical Clustering."
        )

    st.markdown(
        "**This product uses the TMDB API but is not endorsed or certified by TMDB.**"
    )


if __name__ == "__main__":
    main()
