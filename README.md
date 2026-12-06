# MovieAI-Clustering

Proyek **Unsupervised Learning** untuk mengeksplorasi dan mengelompokkan katalog film serta serial dengan **K-Means** dan **Agglomerative Hierarchical Clustering**. Aplikasi Streamlit menyediakan katalog pencarian dan halaman analisis kedua algoritma.

## Status data pada branch main

| Artefak | Isi saat ini |
|---|---|
| Dataset bersih | 4.563 baris × 9 kolom |
| Matriks fitur | 4.563 baris × 53 fitur numerik, ditambah `source_id` |
| Konfigurasi preprocessing | StandardScaler, One-Hot Encoding, Multi-Hot Encoding; bobot genre 0,622931 |
| Label K-Means | 4.563 label, baseline kerja K=3 |
| Data mentah | `data/raw/imdb.csv` — 6.178 baris, 14 kolom |

Dataset bersih memiliki lima fitur clustering: `content_type`, `audience_rating`, `duration_minutes`, `genres`, dan `age_rating`. `source_id`, `title`, `source_name`, dan `source_url` merupakan metadata; `source_id` hanya dipakai untuk menyelaraskan katalog dengan matriks fitur dan label.

Sumber yang dicatat pada data dictionary adalah [IMDb Most Popular Films and Series](https://www.kaggle.com/datasets/mazenramadan/imdb-most-popular-films-and-series), diunggah oleh Mazen Ramadan. Lisensi atau izin redistribusi dataset belum terverifikasi. Jangan mendistribusikan ulang file mentah sebelum ketentuannya dipastikan.

## Struktur direktori utama

```text
data/
├── raw/                         # file mentah tidak disimpan pada main
└── processed/
    ├── movies_clean.csv
    ├── feature_matrix.csv
    └── preprocessing_config.json

notebooks/
├── 01_data_understanding.ipynb
├── 02_preprocessing.ipynb
└── 03_kmeans.ipynb

results/
├── kmeans_results.csv
├── kmeans_metrics.csv
├── kmeans_k_selection.csv
└── ...profil, sensitivitas, dan evaluasi fitur

api/
├── main.py                       # FastAPI read-only untuk frontend React
├── requirements.txt
└── tests/

movie-ai/
├── src/                          # React + TypeScript + Tailwind CSS
├── package.json
└── README.md

app/
├── streamlit_app.py
├── core/
├── pages/
├── requirements.txt
└── README.md

docs/
└── data_dictionary.md

visualizations/
└── ...grafik EDA dan K-Means
```

## Alur pengerjaan notebook

Gunakan Python 3.11 atau lebih baru. Dari root repository:

```powershell
python -m venv .venv
# Aktifkan virtual environment sesuai sistem operasi
python -m pip install --upgrade pip
python -m pip install -r requirements-dev.txt
python -m jupyter lab
```

Jalankan notebook secara berurutan:

1. `notebooks/01_data_understanding.ipynb` — membutuhkan file mentah. Simpan secara lokal sebagai `data/raw/imdb.csv` atau `data/raw/imdb_raw.csv`; di Google Colab notebook menyediakan opsi unggah.
2. `notebooks/02_preprocessing.ipynb` — membaca dataset bersih dan menghasilkan `feature_matrix.csv` serta `preprocessing_config.json`.
3. `notebooks/03_kmeans.ipynb` — mengevaluasi K=2–10, membuat profil kandidat, dan menyimpan label serta metrik K-Means.

Notebook 01 menulis hasil ke `data/processed/movies_clean.csv` dan grafik EDA ke `visualizations/eda_summary.png`, relatif terhadap root repository meskipun notebook dibuka dari folder `notebooks`.

## Status pemilihan K-Means

Artefak hasil pada `main` saat ini menggunakan **K=3 sebagai baseline kerja sementara**, bukan keputusan final. Ukuran cluster adalah 1.907, 1.442, dan 1.214 judul.

| K | Silhouette (lebih tinggi lebih baik) | Davies-Bouldin (lebih rendah lebih baik) | Calinski-Harabasz (lebih tinggi lebih baik) |
|---:|---:|---:|---:|
| 2 | 0,3561 | 1,1523 | 2.416,81 |
| 3 | 0,2417 | 1,5268 | 1.967,03 |
| 4 | 0,2200 | 1,7330 | 1.552,31 |

K=2 unggul pada metrik internal, tetapi profilnya terutama memisahkan Movie dan Series. K=3 menghasilkan dua kelompok yang didominasi film dan satu kelompok yang didominasi serial. Pemilihan final perlu mempertimbangkan tujuan segmentasi, interpretasi profil, dan pembandingan dengan Hierarchical Clustering; jangan menyebut K=3 sebagai terbaik tanpa menjelaskan trade-off tersebut.

## Menjalankan aplikasi Streamlit

Dari root repository:

```powershell
python -m pip install -r app/requirements.txt
python -m streamlit run app/streamlit_app.py
```

Aplikasi memiliki halaman:

- **Katalog MovieAI** — pencarian judul pada dataset lokal, metadata, dan label K-Means.
- **Dashboard** — ringkasan dataset dan profil cluster K-Means.
- **K-Means** — pemilihan K, metrik, PCA, dan profil cluster.
- **Hierarchical Clustering** — Agglomerative Clustering dengan Ward linkage, dendrogram, metrik, PCA, dan profil cluster.
- **Perbandingan Algoritma** — membandingkan K-Means dan Hierarchical pada feature matrix serta nilai K yang sama.
- **Rekomendasi** — mencari kandidat lain dalam cluster yang sama berdasarkan cosine similarity.

Halaman analisis clustering memakai `data/processed/movies_clean.csv` dan `data/processed/feature_matrix.csv`. Dendrogram memakai sampel untuk menjaga keterbacaan; label Hierarchical dihitung pada seluruh observasi. Silhouette menggunakan sampel tetap maksimal 2.000 observasi, sedangkan Davies-Bouldin dan Calinski-Harabasz memakai seluruh observasi.

## Menjalankan frontend React dan API

Repository menyediakan dua antarmuka. Streamlit tetap tersedia untuk eksplorasi analisis, sedangkan React menggunakan FastAPI sebagai backend baca-saja agar tampilan katalog dan hasil clustering memakai artefak penelitian yang sama.

Terminal pertama, dari root repository:

```bash
python -m pip install -r api/requirements.txt
python -m uvicorn api.main:app --reload --host 127.0.0.1 --port 8000
```

Terminal kedua:

```bash
cd movie-ai
npm ci
npm run dev
```

Buka URL Vite yang ditampilkan, umumnya `http://localhost:5173`. Proxy development meneruskan endpoint `/api` dan `/health` ke FastAPI pada port 8000. Dokumentasi API tersedia pada `http://127.0.0.1:8000/docs`.

### Poster katalog (TMDB + OMDb)

Poster katalog memakai manifest lokal agar frontend tidak mengirim pencarian eksternal berulang kali untuk setiap kartu. Jalankan proses pengayaan dari root repository setelah memasang dependensi API:

```powershell
$env:TMDB_BEARER_TOKEN = "TOKEN_TMDB"
$env:OMDB_API_KEY = "KUNCI_OMDB"
python -m api.build_poster_manifest
```

TMDB menjadi sumber utama; OMDb menjadi fallback. OMDb memerlukan API key tersendiri. Proses dapat dilanjutkan: judul yang sudah ditemukan di manifest akan dilewati pada eksekusi berikutnya. Untuk uji coba awal, gunakan `--limit 30`; untuk seluruh katalog, hilangkan opsi tersebut. Jeda default 0,05 detik dapat diubah dengan `--delay`.

Manifest dihasilkan di `data/processed/poster_manifest.csv` dan memuat `source_id`, judul, jenis konten, URL, provider, serta status. Periksa jumlah `found` dan `not_found` setelah proses selesai. Judul tanpa poster pada kedua penyedia tetap diberi placeholder; jangan memasangkan poster judul lain hanya demi memenuhi jumlah.

Manifest yang disertakan pada branch ini berisi 4.563 baris: 4.432 poster ditemukan melalui TMDB (97,13%) dan 131 judul berstatus `not_found`. OMDb fallback sudah diimplementasikan dan diuji dengan mock, tetapi belum divalidasi terhadap layanan OMDb nyata karena `OMDB_API_KEY` belum tersedia. Untuk mencoba fallback tersebut, atur key pada environment proses generator lalu jalankan kembali generator; entri `not_found` akan dicoba ulang, sedangkan entri `found` yang sudah tersimpan dilewati.

Pencarian poster juga memakai `api/poster_tmdb_overrides.json` untuk 54 pasangan judul TMDB yang sudah dicocokkan pada jenis konten dan tahun. Saat runtime, backend memvalidasi ulang ID, jenis media, tahun rilis, dan keberadaan `poster_path`. Jika pasangan itu tidak lolos, pencarian beberapa query TMDB tetap menjadi fallback. File override tidak mengubah manifest maupun hasil clustering.

Untuk menguji ulang 131 entri yang sebelumnya `not_found` tanpa menimpa manifest utama, jalankan dari root repository:

```powershell
python -m api.build_poster_manifest --resume-from data/processed/poster_manifest.csv --output data/processed/poster_manifest_retry.csv --delay 0.30
```

Periksa hasil `poster_manifest_retry.csv` terlebih dahulu sebelum mengganti manifest aktif.


Aplikasi menampilkan logo TMDB dan pemberitahuan atribusi pada halaman **Tentang MovieAI**. Pernyataan atribusi: “This product uses the TMDB API but is not endorsed or certified by TMDB.”

Jangan commit API key. File manifest dapat disimpan lokal atau dikomit sesuai ketentuan lisensi dan atribusi penyedia gambar yang berlaku.

### Endpoint utama API

- `GET /api/dashboard` — ringkasan dataset, profil cluster, dan metrik.
- `GET /api/catalog` — pencarian, filter, sorting, dan paginasi.
- `GET /api/movies/{source_id}` — detail judul.
- `GET /api/clusters/kmeans` dan `GET /api/clusters/hierarchical` — profil cluster.
- `GET /api/comparison` — metrik dan Adjusted Rand Index.
- `GET /api/recommendations/{source_id}` — rekomendasi dalam cluster yang sama berdasarkan cosine similarity.
- `GET /api/poster` — poster TMDB opsional melalui backend.

TMDB token hanya diatur di environment backend sebagai `TMDB_BEARER_TOKEN`. Jangan menaruh token pada variabel `VITE_*` atau source code frontend. Aplikasi tetap dapat menampilkan katalog dan hasil clustering tanpa token poster.

Lihat [panduan API](api/README.md) dan [panduan frontend React](movie-ai/README.md) untuk konfigurasi tambahan.

## Hasil Hierarchical Clustering dan perbandingan (K=3)

Notebook `notebooks/04_hierarchical.ipynb` menjalankan Agglomerative Hierarchical Clustering dengan Ward linkage dan Euclidean distance pada seluruh 4.563 observasi. Notebook `notebooks/05_comparison.ipynb` membandingkan label K-Means dan Hierarchical pada matriks fitur, urutan `source_id`, dan nilai K=3 yang sama.

Hasil validasi otomatis pada GitHub Actions, 5 Desember 2026:

| Metrik | K-Means | Hierarchical |
|---|---:|---:|
| Silhouette | 0,247212 | 0,225422 |
| Davies-Bouldin | 1,526810 | 1,655776 |
| Calinski-Harabasz | 1.967,031076 | 1.828,957100 |

- **Adjusted Rand Index:** 0,729556.
- **Distribusi cluster Hierarchical:** 1.823, 1.240, dan 1.500 judul.
- Seluruh label AHC mencakup 4.563 baris; urutan `source_id` sama dengan label K-Means.

**Catatan interpretasi metrik:** Silhouette pada tabel perbandingan dihitung menggunakan sampel tetap maksimal 2.000 observasi dengan `random_state=42` untuk kedua algoritma. Davies-Bouldin dan Calinski-Harabasz dihitung pada seluruh observasi. Karena itu, Silhouette K-Means 0,247212 pada tabel perbandingan tidak sama dengan nilai 0,241747 pada `results/kmeans_metrics.csv`, yang berasal dari evaluasi baseline terpisah. Jangan membandingkan kedua angka Silhouette tersebut seolah-olah memakai prosedur sampling yang sama.

Workflow validasi menyimpan hasil AHC, profil cluster, tabel perbandingan, dan visualisasi sebagai artefak GitHub Actions bernama `movieai-hierarchical-k3-results`. Notebook juga dapat dijalankan lokal setelah dependensi dan file data pada `main` tersedia.

Token TMDB bersifat **opsional**. Katalog, metadata, dan clustering tetap dapat digunakan tanpa token. Untuk mengaktifkan pencarian poster langsung, atur `TMDB_BEARER_TOKEN` pada environment proses FastAPI. OMDb fallback memerlukan `OMDB_API_KEY` tersendiri. Jangan menaruh token di variabel `VITE_*`, source code frontend, atau commit file rahasia.

## Dokumentasi

- [Data dictionary](docs/data_dictionary.md)
- [Panduan aplikasi Streamlit](app/README.md)
- [PR #7 — pekerjaan Hierarchical dan perbandingan offline](https://github.com/FikriRestuNugraha/MovieAI-Clustering/pull/7)
