# MovieAI-Clustering

Proyek **Unsupervised Learning** untuk mengeksplorasi dan mengelompokkan katalog film serta serial dengan **K-Means** dan **Agglomerative Hierarchical Clustering**. Aplikasi Streamlit menyediakan katalog pencarian dan halaman analisis kedua algoritma.

## Status data pada branch main

| Artefak | Isi saat ini |
|---|---|
| Dataset bersih | 4.563 baris × 9 kolom |
| Matriks fitur | 4.563 baris × 53 fitur numerik, ditambah `source_id` |
| Konfigurasi preprocessing | StandardScaler, One-Hot Encoding, Multi-Hot Encoding; bobot genre 0,622931 |
| Label K-Means | 4.563 label, baseline kerja K=3 |
| Data mentah | Tidak disimpan pada `main`; tersedia pada branch `feat/dataset-eda` |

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
python -m pip install -r requirements.txt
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

**Catatan integrasi notebook:** notebook dan artefak eksperimen Hierarchical offline (`04_hierarchical.ipynb`, `05_comparison.ipynb`, dan `hierarchical_results.csv`) masih berada pada PR #7 dan belum menjadi bagian branch `main`. Jangan mencampur hasil Hierarchical K=4 dari branch tersebut dengan label K-Means K=3 pada `main`; pembandingan harus memakai nilai K yang sama.

Token TMDB bersifat **opsional**. Katalog, metadata, dan clustering tetap dapat digunakan tanpa token; poster otomatis membutuhkan TMDB API Read Access Token lokal di `.streamlit/secrets.toml`. Jangan commit token atau file secrets.

## Dokumentasi

- [Data dictionary](docs/data_dictionary.md)
- [Panduan aplikasi Streamlit](app/README.md)
- [PR #7 — pekerjaan Hierarchical dan perbandingan offline](https://github.com/FikriRestuNugraha/MovieAI-Clustering/pull/7)
