# MovieAI API

Backend **FastAPI baca-saja** untuk menyajikan katalog film dan serial, hasil K-Means, hasil Agglomerative Hierarchical Clustering, metrik evaluasi, rekomendasi, dan poster kepada frontend React.

API tidak melatih ulang model pada setiap permintaan. API membaca dan memvalidasi artefak penelitian yang telah disiapkan di repository.

## Data dan artefak runtime

| File | Isi |
|---|---|
| `data/processed/movies_clean.csv` | 4.563 judul, 9 kolom |
| `data/processed/feature_matrix.csv` | 4.563 observasi × 53 fitur numerik ditambah `source_id` |
| `data/processed/poster_manifest.csv` | Manifest poster berdasarkan `source_id` |
| `results/kmeans_results.csv` | Label K-Means K=3 |
| `results/hierarchical_labels_k3.json.gz` | Label Hierarchical K=3 |
| `results/metrics_comparison.csv` | Metrik perbandingan kedua algoritma |
| `api/poster_tmdb_overrides.json` | Pasangan TMDB terkurasi untuk pencarian poster |

Saat data dimuat, API memvalidasi jumlah observasi, keunikan dan urutan `source_id`, jumlah fitur, serta label K=3. API akan menghasilkan pesan error yang menjelaskan artefak yang tidak sesuai.

Semua path data dihitung relatif terhadap root repository. Karena itu, backend pada deployment Vercel menggunakan root repository (`.`), bukan hanya folder `api/`.

## Menjalankan secara lokal

Gunakan Python 3.11 atau lebih baru. Dari root repository:

```bash
python -m venv .venv
```

Aktifkan virtual environment, lalu jalankan:

```bash
python -m pip install --upgrade pip
python -m pip install -r api/requirements.txt
python -m uvicorn api.main:app --reload --host 127.0.0.1 --port 8000
```

Endpoint lokal:
- Health check: `http://127.0.0.1:8000/health`
- API docs: `http://127.0.0.1:8000/docs`
- OpenAPI schema: `http://127.0.0.1:8000/openapi.json`

## Endpoint

| Method | Endpoint | Keterangan |
|---|---|---|
| GET | `/health` | Status layanan |
| GET | `/api/dashboard` | Ringkasan dataset, genre, profil cluster, dan metrik |
| GET | `/api/catalog` | Pencarian, filter, sorting, dan paginasi katalog |
| GET | `/api/movies/{source_id}` | Detail satu judul |
| GET | `/api/clusters/kmeans` | Profil cluster K-Means |
| GET | `/api/clusters/hierarchical` | Profil cluster Hierarchical |
| GET | `/api/comparison` | Metrik dan Adjusted Rand Index |
| GET | `/api/recommendations/{source_id}` | Rekomendasi dalam cluster yang sama |
| GET | `/api/poster` | Poster dari manifest atau provider opsional |

Parameter katalog:
- `q`: kata kunci judul, genre, klasifikasi usia, atau source ID.
- `type`: `Movie` atau `Series`.
- `genre`: genre yang dipilih.
- `algorithm`: `kmeans` atau `hierarchical`.
- `cluster`: ID cluster.
- `sort`: `rating`, `title`, atau `duration`.
- `offset` dan `limit`: paginasi.

Contoh:

```text
GET /api/catalog?q=Jumanji&limit=10
GET /api/catalog?type=Series&algorithm=hierarchical&cluster=1
GET /api/recommendations/IMDB_0001?algorithm=kmeans&limit=8
```

Ganti contoh `source_id` dengan ID yang benar-benar tersedia di katalog.

## Dependensi

- `requirements.txt` di root repository berisi dependensi runtime yang digunakan untuk deployment Vercel.
- `api/requirements.txt` berisi dependensi untuk pengembangan dan menjalankan API lokal, termasuk Uvicorn dan Pytest.
- `requirements-dev.txt` berisi dependensi notebook dan eksperimen, termasuk scikit-learn.

Kode runtime API menggunakan FastAPI, NumPy, Pandas, dan Requests. Perhitungan Adjusted Rand Index serta cosine similarity pada API dilakukan menggunakan NumPy agar scikit-learn/SciPy tidak perlu dimasukkan ke bundle fungsi backend.

Jalankan pengujian API dari root repository:

```bash
python -m pytest api/tests -q
```

## Deployment Vercel

Aplikasi Production:
- Frontend: https://movieai-clustering-z62z.vercel.app/
- Health check: https://movieai-clustering-z62z.vercel.app/health
- Dashboard API: https://movieai-clustering-z62z.vercel.app/api/dashboard
- API docs: https://movieai-clustering-z62z.vercel.app/docs

Konfigurasi multi-service berada di `vercel.json`. Backend menggunakan:
- Root: `.` (root repository).
- Framework: FastAPI.
- Entrypoint: `api.main:app`.
- Include files: artefak runtime yang dibaca API dari `data/processed/`, `results/`, dan file override poster.

Jangan mengubah root service backend menjadi `api/`, karena file data dan hasil penelitian berada di luar folder tersebut.

## Poster TMDB dan OMDb (opsional)

Urutan sumber poster:
1. `data/processed/poster_manifest.csv`.
2. Pencarian TMDB jika `TMDB_BEARER_TOKEN` tersedia.
3. OMDb fallback jika `OMDB_API_KEY` tersedia.

Atur secret hanya pada environment backend. Jangan menyimpan token di source code, GitHub, atau variabel frontend `VITE_*`.

Tanpa token, katalog, detail metadata, dashboard, clustering, perbandingan, dan rekomendasi tetap berfungsi. Poster yang tidak ditemukan akan menggunakan fallback UI.

`api/poster_tmdb_overrides.json` berisi pasangan TMDB terkurasi yang divalidasi kembali berdasarkan ID, jenis media, tahun rilis, dan keberadaan `poster_path`. File tersebut hanya memengaruhi pencarian poster, bukan feature matrix atau label clustering.

Untuk menjalankan ulang proses pengayaan poster tanpa menimpa manifest utama:

```powershell
python -m api.build_poster_manifest --resume-from data/processed/poster_manifest.csv --output data/processed/poster_manifest_retry.csv --delay 0.30
```

Periksa hasil manifest baru sebelum mengganti manifest aktif.

## CORS

Secara default, API mengizinkan Vite lokal pada:
- `http://localhost:5173`
- `http://127.0.0.1:5173`
- `http://localhost:4173`

Untuk frontend dan backend dengan origin terpisah, atur `MOVIEAI_CORS_ORIGINS` pada environment backend sebagai daftar origin yang dipisahkan koma. Deployment Vercel saat ini menggunakan rewrite satu domain, sehingga frontend mengakses API melalui same-origin.

## Metodologi dan batasan

- Label K-Means dan Hierarchical yang disajikan menggunakan baseline kerja K=3.
- Hierarchical menggunakan Agglomerative Clustering, Ward linkage, dan Euclidean distance pada 4.563 observasi.
- Rekomendasi menggunakan cosine similarity pada feature matrix 53 dimensi dan hanya mengambil kandidat dari cluster yang sama.
- Skor similarity ditampilkan pada skala 0–100 dan bukan probabilitas.
- Silhouette pada tabel perbandingan menggunakan sampel tetap maksimal 2.000 observasi dengan `random_state=42`; Davies-Bouldin dan Calinski-Harabasz menggunakan seluruh observasi.
