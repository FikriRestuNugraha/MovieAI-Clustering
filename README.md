# MovieAI-Clustering

Proyek pengelompokan katalog film dan serial menggunakan **K-Means**. Dataset berisi metadata judul, jenis konten, rating penonton, durasi, genre, dan klasifikasi usia.

## Alur proyek

1. **Data understanding dan cleaning** — membaca dataset mentah, mengaudit duplikasi dan nilai tidak valid, lalu membuat dataset bersih.
2. **Preprocessing** — menstandarkan fitur numerik, melakukan One-Hot Encoding pada kategori, dan Multi-Hot Encoding pada genre.
3. **K-Means** — membandingkan kandidat jumlah cluster menggunakan Silhouette Score, Davies-Bouldin Index, dan Calinski-Harabasz Score.
4. **Aplikasi katalog** — mencari judul pada dataset lokal dan menampilkan metadata serta label cluster. Poster diambil secara terpisah dari TMDB.

## Dataset

Sumber yang dicatat pada data dictionary:

- Dataset: [IMDb Most Popular Films and Series](https://www.kaggle.com/datasets/mazenramadan/imdb-most-popular-films-and-series)
- Pengunggah: Mazen Ramadan
- Dataset mentah pada branch EDA: `data/raw/imdb.csv` — 6.178 baris dan 14 kolom.
- Dataset bersih: `data/processed/movies_clean.csv` — **4.563 baris dan 9 kolom**.

Dataset bersih memuat lima fitur clustering: `content_type`, `audience_rating`, `duration_minutes`, `genres`, dan `age_rating`. Kolom `source_id`, `title`, `source_name`, dan `source_url` adalah metadata; `source_id` dipakai untuk menghubungkan data dengan label cluster.

Lisensi atau izin redistribusi dataset belum dinyatakan terverifikasi pada dokumentasi proyek. Periksa ketentuan sumber sebelum mendistribusikan ulang dataset mentah.

## Struktur direktori

```text
data/
├── raw/
│   └── imdb.csv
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
└── ...hasil evaluasi dan profil cluster

app/
├── streamlit_app.py
├── requirements.txt
└── README.md

docs/
└── data_dictionary.md

visualizations/
└── ...grafik EDA dan clustering
```

## Instalasi lingkungan notebook

Disarankan memakai Python 3.11 atau lebih baru.

```bash
python -m venv .venv
```

Aktifkan virtual environment sesuai sistem operasi, lalu jalankan:

```bash
python -m pip install --upgrade pip
python -m pip install -r requirements.txt
python -m jupyter lab
```

Buka dan jalankan notebook secara berurutan dari root repository:

1. `notebooks/01_data_understanding.ipynb`
2. `notebooks/02_preprocessing.ipynb`
3. `notebooks/03_kmeans.ipynb`

Notebook EDA menyimpan dataset bersih ke `data/processed/movies_clean.csv`. Notebook preprocessing membuat `feature_matrix.csv` dan `preprocessing_config.json`. Notebook K-Means menghasilkan label, metrik, profil cluster, dan visualisasi.

## Status hasil K-Means pada artefak saat ini

Artefak hasil yang tersimpan pada branch integrasi ini menggunakan **K=3**, dengan ukuran cluster 1.907, 1.442, dan 1.214 judul. Namun, evaluasi kandidat menunjukkan K=2 memiliki Silhouette Score lebih tinggi daripada K=3. K=2 lebih banyak memisahkan jenis konten Movie dan Series, sedangkan K=3 menghasilkan profil yang lebih beragam.

Karena itu, alasan pemilihan jumlah cluster perlu dibahas dan disepakati dalam laporan akhir. Jangan menyebut K=3 sebagai pilihan terbaik hanya berdasarkan ukuran atau variasi profil tanpa menjelaskan trade-off metriknya.

## Menjalankan aplikasi Streamlit

Instal dependensi aplikasi:

```bash
python -m pip install -r app/requirements.txt
```

Jalankan dari root repository:

```bash
python -m streamlit run app/streamlit_app.py
```

Aplikasi membutuhkan `data/processed/movies_clean.csv` dan `results/kmeans_results.csv`. Token TMDB bersifat **opsional**: pencarian katalog dan metadata tetap dapat digunakan tanpa token, sedangkan poster otomatis hanya aktif setelah token dikonfigurasi.

Untuk mengaktifkan poster, salin `.streamlit/secrets.toml.example` menjadi `.streamlit/secrets.toml`, lalu isi token secara lokal. Jangan commit file secrets atau token ke GitHub.

## Dokumentasi tambahan

- [Data dictionary](docs/data_dictionary.md)
- [Panduan aplikasi Streamlit](app/README.md)
