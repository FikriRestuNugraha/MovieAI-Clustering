# MovieAI React Frontend

Frontend MovieAI menggunakan **React, TypeScript, Vite, Tailwind CSS**, dan Lucide Icons. Frontend berkomunikasi dengan backend FastAPI untuk mengambil katalog, label clustering, metrik evaluasi, rekomendasi, dan poster.

## Demo Production

https://movieai-clustering-z62z.vercel.app/

Frontend dan backend Production berada pada satu domain Vercel. Request `/api/*` dan `/health` diarahkan ke service FastAPI melalui rewrites di `vercel.json`.

## Fitur

- Dashboard ringkasan dataset dan profil cluster.
- Katalog 4.563 judul dengan pencarian, filter, sorting, dan paginasi.
- Detail film dan serial.
- Profil K-Means dan Hierarchical dari label penelitian yang telah divalidasi.
- Perbandingan metrik K=3 dan Adjusted Rand Index.
- Rekomendasi cosine similarity dalam cluster yang sama.
- Poster melalui backend, menggunakan manifest lokal dan provider opsional.

## Prasyarat

- Node.js 24 disarankan.
- npm.
- Backend FastAPI dan artefak dataset tersedia pada root repository.

## Menjalankan secara lokal

Jalankan backend dari root repository terlebih dahulu.

Terminal pertama:

```bash
python -m venv .venv
```

Aktifkan virtual environment, lalu:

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

Buka URL Vite yang ditampilkan (umumnya `http://localhost:5173`). Proxy development pada `vite.config.ts` meneruskan request `/api` dan `/health` ke `http://127.0.0.1:8000`.

Build frontend lokal:

```bash
npm run build
```

## Konfigurasi environment

| Variabel | Kegunaan |
|---|---|
| `VITE_API_BASE_URL` | Kosong untuk memakai same-origin. Isi hanya jika API berada pada origin terpisah. |
| `VITE_API_PROXY_TARGET` | Target proxy Vite saat development; default `http://127.0.0.1:8000`. |

Jangan menaruh `TMDB_BEARER_TOKEN` atau `OMDB_API_KEY` pada variabel `VITE_*`. Variabel dengan prefix tersebut akan masuk ke bundle browser. Token poster hanya boleh disimpan di environment backend.

## Deployment

Pengaturan deployment multi-service berada di `vercel.json` pada root repository:

- Service frontend memakai root `movie-ai` dan framework Vite.
- Service backend memakai root repository `.` dan entry point `api.main:app`.
- Rewrites mengarahkan `/api/*`, `/health`, dan dokumentasi API ke backend.
- Rute frontend lainnya diarahkan ke service Vite.

Jangan deploy frontend sebagai root repository atau mengubah root backend menjadi folder `api` dalam konfigurasi multi-service saat ini. Keduanya menggunakan root service masing-masing seperti yang didefinisikan di `vercel.json`.

Lihat [panduan deployment Vercel](../docs/deployment-vercel.md).

## Kontrak data dan metodologi

- Frontend hanya menampilkan label clustering kanonis yang diberikan backend; frontend tidak melatih model dan tidak membuat label cluster sendiri.
- Label K-Means berasal dari `results/kmeans_results.csv`.
- Label Hierarchical berasal dari Agglomerative Clustering K=3, Ward linkage, Euclidean distance, pada 4.563 observasi.
- Feature matrix berisi 53 fitur numerik.
- Skor similarity 0–100 bukan probabilitas.
- Poster adalah lapisan visual, bukan fitur model atau input clustering.
