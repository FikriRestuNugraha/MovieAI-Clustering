# Deployment MovieAI ke Vercel

Dokumen ini mencatat arsitektur dan konfigurasi deployment Production MovieAI.

## URL Production

- Aplikasi: https://movieai-clustering-z62z.vercel.app/
- Health check: https://movieai-clustering-z62z.vercel.app/health
- Dashboard API: https://movieai-clustering-z62z.vercel.app/api/dashboard
- API docs: https://movieai-clustering-z62z.vercel.app/docs

Status deployment Production telah terlihat sebagai `Ready` pada dashboard Vercel. Pengujian API menghasilkan:
- `/health`: `{"status":"ok","service":"movieai-api"}`.
- `/api/dashboard`: memuat 4.563 judul, 53 fitur, profil K-Means, profil Hierarchical, metrik, dan Adjusted Rand Index.

## Arsitektur multi-service

Konfigurasi berada pada `vercel.json` di root repository.

| Service | Root | Framework | Entrypoint |
|---|---|---|---|
| frontend | `movie-ai` | Vite | Ditangani oleh Vite |
| backend | `.` | FastAPI | `api.main:app` |

Rewrites:
- `/api/(.*)` → backend.
- `/health` → backend.
- `/docs`, `/openapi.json`, dan `/redoc` → backend.
- `/(.*)` → frontend.

## File yang harus masuk ke fungsi backend

API membaca file dari root repository. Konfigurasi `includeFiles` saat ini mencakup:
- `data/processed/movies_clean.csv`
- `data/processed/feature_matrix.csv`
- `data/processed/poster_manifest.csv`
- `results/kmeans_results.csv`
- `results/hierarchical_labels_k3.json.gz`
- `results/metrics_comparison.csv`
- `api/poster_tmdb_overrides.json`

**Jangan mengubah root backend menjadi `api/`**. File dataset dan hasil penelitian berada di folder lain pada root repository.

## Dependensi dan ukuran fungsi

`requirements.txt` di root repository dipakai untuk dependensi runtime backend yang ringan:
- FastAPI
- Pandas
- NumPy
- Requests

`api/requirements.txt` menambahkan Uvicorn, HTTPX, dan Pytest untuk pengembangan API lokal. `requirements-dev.txt` menambahkan scikit-learn, Matplotlib, Seaborn, dan Jupyter untuk eksperimen notebook.

API menggunakan implementasi NumPy untuk Adjusted Rand Index dan cosine similarity agar scikit-learn/SciPy tidak ikut dimasukkan ke bundle fungsi backend. Jangan menambahkan dependensi eksperimen ke runtime backend kecuali diperlukan oleh kode API.

## Environment variables

Opsional pada backend:
- `TMDB_BEARER_TOKEN`: mengaktifkan pencarian poster langsung ke TMDB jika poster tidak tersedia di manifest.
- `OMDB_API_KEY`: mengaktifkan fallback poster OMDb.

Jangan menaruh token tersebut pada variabel frontend `VITE_*`, source code, atau commit GitHub.

`MOVIEAI_CORS_ORIGINS` hanya diperlukan jika frontend dan backend memakai origin terpisah. Pada konfigurasi Production saat ini, rewrites Vercel menyajikan keduanya melalui satu domain.

## Redeploy setelah perubahan

Jika repository masih terhubung ke Vercel melalui GitHub:
1. Push perubahan ke branch Production yang terhubung (`main`).
2. Periksa deployment baru pada Vercel Dashboard.
3. Pastikan kedua service selesai dibangun.
4. Uji `/health` dan `/api/dashboard`.
5. Buka halaman utama dan uji katalog, kedua algoritma, perbandingan, serta rekomendasi.

Jika perubahan tidak ter-deploy otomatis, gunakan Redeploy dari deployment terbaru di Vercel Dashboard.

## Troubleshooting

### Invalid request pada `includeFiles`
`includeFiles` harus berupa pola glob string, bukan array. Periksa nilai pada `vercel.json`.

### `LAMBDA_SIZE_EXCEEDED`
Periksa dependensi runtime. Jangan memasukkan paket notebook/visualisasi ke `requirements.txt` root. Dependensi eksperimen disimpan pada `requirements-dev.txt`.

### API mengembalikan error artefak tidak ditemukan
Periksa:
- Root backend tetap `.`.
- Nama file dan path sesuai dengan konstanta path di `api/main.py`.
- Semua file runtime tercantum dalam `includeFiles`.

### Frontend tidak dapat mengakses API
Periksa rewrites pada `vercel.json`. Untuk deployment same-origin, `VITE_API_BASE_URL` biasanya dibiarkan kosong.
