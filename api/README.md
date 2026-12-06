# MovieAI API

API baca-saja untuk menyajikan dataset penelitian dan hasil clustering kepada frontend React. API membaca artefak kanonis dari root repository; API tidak melatih ulang model pada setiap permintaan.

## Prasyarat data

- `data/processed/movies_clean.csv` — 4.563 judul.
- `data/processed/feature_matrix.csv` — 4.563 observasi × 53 fitur.
- `results/kmeans_results.csv` — label K-Means K=3.
- `results/hierarchical_labels_k3.json.gz` — label Hierarchical K=3 yang diekspor dari workflow validasi.
- `results/metrics_comparison.csv` — metrik perbandingan kedua algoritma.

Saat startup API memvalidasi jumlah baris, keunikan dan urutan `source_id`, jumlah fitur, serta label K=3. API akan gagal dengan pesan yang jelas jika artefak tidak sesuai.

## Instalasi dan menjalankan

Dari root repository:

```bash
python -m venv .venv
# Aktifkan virtual environment
python -m pip install --upgrade pip
python -m pip install -r api/requirements.txt
python -m uvicorn api.main:app --reload --host 127.0.0.1 --port 8000
```

Dokumentasi interaktif: http://127.0.0.1:8000/docs

## Endpoint

| Method | Endpoint | Keterangan |
|---|---|---|
| GET | `/health` | Status layanan |
| GET | `/api/dashboard` | Ringkasan dataset, genre, cluster, dan metrik |
| GET | `/api/catalog` | Katalog dengan pencarian, filter, dan paginasi |
| GET | `/api/movies/{source_id}` | Detail satu judul |
| GET | `/api/clusters/kmeans` | Profil cluster K-Means |
| GET | `/api/clusters/hierarchical` | Profil cluster Hierarchical |
| GET | `/api/comparison` | Metrik dan Adjusted Rand Index |
| GET | `/api/recommendations/{source_id}` | Rekomendasi cosine similarity dalam cluster sama |
| GET | `/api/poster` | Poster TMDB opsional, token hanya di server |

Parameter katalog yang tersedia: `q`, `type`, `genre`, `algorithm`, `cluster`, `sort`, `offset`, dan `limit`.

## TMDB (opsional)

Poster diminta melalui backend agar token tidak pernah masuk ke bundle JavaScript frontend. Atur environment variable `TMDB_BEARER_TOKEN` pada proses API. Jangan menaruh token pada `VITE_*` dan jangan commit token.

Tanpa token, endpoint poster mengembalikan `poster_url: null`; katalog dan seluruh hasil clustering tetap berfungsi.

### Peningkatan pencarian poster

- `api/poster_tmdb_overrides.json` berisi 54 pasangan TMDB yang telah diperiksa berdasarkan identitas judul, jenis konten, dan tahun. Backend mengambil detail berdasarkan TMDB ID lalu memvalidasi jenis media, ID, tahun, dan `poster_path` sebelum mengembalikan gambar.
- Pasangan terkurasi hanya dipakai untuk pengambilan poster; file ini tidak mengubah `poster_manifest.csv`, label cluster, feature matrix, ataupun model.
- Jika tidak ada pasangan terkurasi yang lolos validasi, backend mencoba beberapa query (judul kanonis/alias lalu judul dataset) dan memilih hasil dengan skor judul serta sinyal tahun. Pencarian tetap dibatasi ke endpoint `movie` atau `tv` sesuai `content_type`.
- Saat menjalankan ulang pengayaan, gunakan file keluaran terpisah agar manifest lama tetap aman:

```powershell
python -m api.build_poster_manifest --resume-from data/processed/poster_manifest.csv --output data/processed/poster_manifest_retry.csv --delay 0.30
```

Perintah tersebut mempertahankan semua baris `found` dari manifest sumber, mencoba kembali baris yang belum ditemukan, lalu menulis hasil ke `poster_manifest_retry.csv`. Periksa jumlah baris dan kandidat baru sebelum mengganti manifest aktif.


## CORS

Secara default, API mengizinkan Vite lokal pada port 5173 dan preview pada port 4173. Untuk deployment, set `MOVIEAI_CORS_ORIGINS` sebagai daftar origin dipisahkan koma, misalnya `https://movieai.example.com`.

## Metodologi

- Label K-Means dan Hierarchical menggunakan baseline kerja K=3.
- Label Hierarchical yang disimpan berasal dari Agglomerative Clustering, Ward linkage, Euclidean distance, seluruh 4.563 observasi.
- Rekomendasi menghitung cosine similarity pada matriks fitur 53 dimensi dan hanya mengambil kandidat dalam cluster yang sama.
- Skor similarity dipetakan ke skala 0–100 untuk tampilan; bukan probabilitas.
- Silhouette pada perbandingan menggunakan sampel tetap maksimal 2.000 observasi dengan random state 42.
