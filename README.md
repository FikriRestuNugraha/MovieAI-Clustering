# MovieAI-Clustering

Aplikasi eksplorasi dan pengelompokan katalog film serta serial menggunakan **K-Means** dan **Agglomerative Hierarchical Clustering**. Repository ini memuat dataset hasil preprocessing, feature matrix, label clustering, evaluasi model, API FastAPI, frontend React, dan aplikasi Streamlit untuk eksplorasi analisis.

## Demo online

| Komponen | URL |
|---|---|
| **Aplikasi MovieAI (Production)** | https://movieai-clustering-z62z.vercel.app/ |
| Health check API | https://movieai-clustering-z62z.vercel.app/health |
| Dashboard API | https://movieai-clustering-z62z.vercel.app/api/dashboard |
| Dokumentasi interaktif API | https://movieai-clustering-z62z.vercel.app/docs |

Deployment Production telah diuji pada 6 Desember 2026. Endpoint health check mengembalikan status `ok`, sedangkan endpoint dashboard berhasil memuat seluruh 4.563 judul beserta profil cluster dan metrik evaluasi.

## Ringkasan proyek

| Komponen | Kondisi |
|---|---:|
| Dataset bersih | 4.563 baris × 9 kolom |
| Film | 3.327 |
| Serial | 1.236 |
| Feature matrix | 4.563 observasi × 53 fitur numerik |
| Fitur clustering | 5 fitur konseptual |
| Algoritma | K-Means dan Agglomerative Hierarchical Clustering |
| Jumlah cluster yang ditampilkan | K=3 sebagai baseline kerja |
| Poster pada manifest | 4.432 ditemukan dari 4.563 judul (97,13%) |

Dataset bersih menggunakan lima fitur untuk clustering: `content_type`, `audience_rating`, `duration_minutes`, `genres`, dan `age_rating`. Kolom `source_id`, `title`, `source_name`, dan `source_url` merupakan identitas atau metadata. `source_id` dipakai untuk menyelaraskan katalog, feature matrix, dan label clustering.

Sumber dataset yang dicatat pada data dictionary adalah [IMDb Most Popular Films and Series](https://www.kaggle.com/datasets/mazenramadan/imdb-most-popular-films-and-series), diunggah oleh Mazen Ramadan. Lisensi atau izin redistribusi dataset belum terverifikasi. Periksa ketentuan sumber sebelum mendistribusikan ulang data mentah.

## Aplikasi dan arsitektur

Versi online menggunakan React sebagai frontend dan FastAPI sebagai backend. Keduanya didefinisikan sebagai dua service dalam `vercel.json` dan disajikan melalui satu domain Vercel.

```mermaid
flowchart TD
    U[Pengguna / Browser] --> FE[Frontend React + Vite]
    FE -->|/api/* dan /health| API[Backend FastAPI]
    API --> D[data/processed]
    API --> R[results]
    API --> P[Poster manifest dan TMDB opsional]
```

| Service | Lokasi | Tanggung jawab |
|---|---|---|
| Frontend | `movie-ai/` | UI, dashboard, katalog, visualisasi profil cluster, perbandingan, dan rekomendasi |
| Backend | `api/main.py` | API baca-saja, validasi artefak, pencarian katalog, profil cluster, rekomendasi, dan poster |
| Artefak data | `data/processed/` | Dataset bersih, feature matrix, dan poster manifest |
| Hasil penelitian | `results/` | Label K-Means, label Hierarchical, dan metrik perbandingan |
| Aplikasi analisis | `app/` | Aplikasi Streamlit untuk eksplorasi analisis secara terpisah |

**Catatan:** Streamlit tetap tersedia di repository untuk eksplorasi analisis. Aplikasi Production yang ditautkan di atas adalah frontend React + FastAPI.

## Hasil evaluasi clustering

Hasil perbandingan K=3 yang digunakan oleh API:

| Metrik | K-Means | Hierarchical | Interpretasi |
|---|---:|---:|---|
| Silhouette | 0,247212 | 0,225422 | Lebih tinggi lebih baik |
| Davies-Bouldin | 1,526810 | 1,655776 | Lebih rendah lebih baik |
| Calinski-Harabasz | 1.967,031076 | 1.828,957100 | Lebih tinggi lebih baik |

**Adjusted Rand Index: 0,729556.**

Distribusi cluster:

| Algoritma | Cluster 0 | Cluster 1 | Cluster 2 |
|---|---:|---:|---:|
| K-Means | 1.907 | 1.442 | 1.214 |
| Hierarchical | 1.823 | 1.240 | 1.500 |

Silhouette pada tabel perbandingan dihitung menggunakan sampel tetap maksimal 2.000 observasi dengan `random_state=42` untuk kedua algoritma. Davies-Bouldin dan Calinski-Harabasz dihitung menggunakan seluruh observasi. Angka ini tidak boleh dicampur dengan hasil evaluasi baseline K-Means terpisah yang menggunakan prosedur evaluasi berbeda.

**K=3 adalah baseline kerja untuk eksplorasi dan perbandingan, bukan klaim bahwa K=3 selalu merupakan jumlah cluster terbaik.** Interpretasi profil dan tujuan segmentasi tetap perlu dipertimbangkan bersama metrik internal.

## Fitur aplikasi React

- Dashboard ringkasan dataset, genre, dan profil cluster.
- Katalog film dan serial dengan pencarian, filter, pengurutan, serta paginasi.
- Detail judul dan metadata.
- Halaman analisis K-Means.
- Halaman analisis Hierarchical Clustering.
- Perbandingan metrik kedua algoritma dan Adjusted Rand Index.
- Rekomendasi judul lain dalam cluster yang sama berdasarkan cosine similarity.
- Poster dari manifest lokal, dengan pencarian TMDB/OMDb opsional melalui backend.

Skor kemiripan rekomendasi dipetakan ke skala 0–100 untuk tampilan. Skor tersebut **bukan probabilitas**.

## Struktur repository

```text
MovieAI-Clustering/
├── .github/
│   └── workflows/
│       └── validate-hierarchical.yml
├── api/
│   ├── main.py
│   ├── requirements.txt
│   ├── poster_tmdb_overrides.json
│   └── tests/
├── app/
│   ├── streamlit_app.py
│   ├── core/
│   ├── pages/
│   └── requirements.txt
├── data/
│   └── processed/
│       ├── movies_clean.csv
│       ├── feature_matrix.csv
│       ├── preprocessing_config.json
│       └── poster_manifest.csv
├── docs/
│   ├── data_dictionary.md
│   └── deployment-vercel.md
├── movie-ai/
│   ├── src/
│   ├── package.json
│   ├── package-lock.json
│   └── vite.config.ts
├── notebooks/
│   ├── 01_data_understanding.ipynb
│   ├── 02_preprocessing.ipynb
│   ├── 03_kmeans.ipynb
│   ├── 04_hierarchical.ipynb
│   └── 05_comparison.ipynb
├── results/
│   ├── kmeans_results.csv
│   ├── hierarchical_labels_k3.json.gz
│   ├── metrics_comparison.csv
│   └── ...hasil evaluasi dan profil
├── visualizations/
├── requirements.txt
├── requirements-dev.txt
├── vercel.json
└── README.md
```

File data mentah `data/raw/imdb.csv` digunakan secara lokal pada tahap awal dan tidak disimpan di branch `main`. Artefak yang dibutuhkan aplikasi Production disertakan secara eksplisit melalui konfigurasi `includeFiles` pada `vercel.json`.

## Menjalankan aplikasi React + FastAPI secara lokal

Gunakan Python 3.11 atau lebih baru dan Node.js 24.

### 1. Jalankan backend

Dari root repository:

```bash
python -m venv .venv
```

Aktifkan virtual environment, kemudian:

```bash
python -m pip install --upgrade pip
python -m pip install -r api/requirements.txt
python -m uvicorn api.main:app --reload --host 127.0.0.1 --port 8000
```

Backend lokal tersedia di `http://127.0.0.1:8000`. Dokumentasi API: `http://127.0.0.1:8000/docs`.

### 2. Jalankan frontend

Buka terminal kedua:

```bash
cd movie-ai
npm ci
npm run dev
```

Buka URL Vite yang ditampilkan (umumnya `http://localhost:5173`). Proxy pada `vite.config.ts` meneruskan `/api` dan `/health` ke backend lokal.

Panduan lebih lengkap:
- [Panduan API](api/README.md)
- [Panduan frontend React](movie-ai/README.md)

## Menjalankan aplikasi Streamlit

Aplikasi Streamlit disediakan sebagai antarmuka eksplorasi analisis yang terpisah.

Dari root repository:

```bash
python -m pip install -r app/requirements.txt
python -m streamlit run app/streamlit_app.py
```

Lihat [panduan aplikasi Streamlit](app/README.md).

## Dependensi Python

Dependensi dipisahkan sesuai tujuan agar bundle backend Production tetap ringan.

| File | Penggunaan |
|---|---|
| `requirements.txt` | Dependensi runtime backend yang digunakan saat deployment Vercel |
| `api/requirements.txt` | Dependensi untuk menjalankan dan menguji API secara lokal, termasuk Uvicorn dan Pytest |
| `requirements-dev.txt` | Dependensi pengembangan/eksperimen, termasuk scikit-learn, Matplotlib, Seaborn, dan Jupyter |
| `app/requirements.txt` | Dependensi khusus aplikasi Streamlit |

Jangan menambahkan dependensi notebook atau visualisasi penelitian ke dependensi runtime backend kecuali memang dibutuhkan oleh kode API.

## Deployment Vercel

Deployment Production menggunakan konfigurasi multi-service pada `vercel.json`:

- Service `frontend`: root `movie-ai`, framework Vite.
- Service `backend`: root repository `.`, framework FastAPI, entry point `api.main:app`.
- Rewrite `/api/*`, `/health`, dan dokumentasi API diarahkan ke backend.
- Rute lainnya diarahkan ke frontend.
- Artefak katalog, feature matrix, label clustering, metrik, dan poster manifest disertakan pada fungsi backend melalui `includeFiles`.

**Jangan mengubah root backend menjadi `api/`**. Backend membutuhkan file yang berada di folder `data/processed/` dan `results/` pada root repository.

Panduan lengkap: [Deployment Vercel](docs/deployment-vercel.md).

## Konfigurasi poster

Poster menggunakan `data/processed/poster_manifest.csv` sebagai sumber utama. Untuk pengayaan manifest secara lokal, atur token pada environment proses dan jangan commit secret:

```powershell
$env:TMDB_BEARER_TOKEN = "TOKEN_TMDB"
$env:OMDB_API_KEY = "KUNCI_OMDB"
python -m api.build_poster_manifest
```

TMDB menjadi sumber utama dan OMDb dapat menjadi fallback jika API key tersedia. Kedua token bersifat opsional untuk fungsi katalog dan clustering. Jangan pernah menaruh token pada variabel `VITE_*` atau source code frontend.

Aplikasi menampilkan atribusi TMDB: “This product uses the TMDB API but is not endorsed or certified by TMDB.”

## Dokumentasi

- [Data dictionary](docs/data_dictionary.md)
- [Panduan API](api/README.md)
- [Panduan frontend](movie-ai/README.md)
- [Panduan aplikasi Streamlit](app/README.md)
- [Panduan deployment Vercel](docs/deployment-vercel.md)
- [PR #7 — pekerjaan Hierarchical dan perbandingan offline](https://github.com/FikriRestuNugraha/MovieAI-Clustering/pull/7)
