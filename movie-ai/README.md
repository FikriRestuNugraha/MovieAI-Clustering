# MovieAI React Frontend

Frontend React + TypeScript + Tailwind CSS untuk menampilkan dataset penelitian MovieAI melalui FastAPI.

## Prasyarat

- Node.js 24 (atau versi yang memenuhi kebutuhan Vite pada `package.json`).
- Backend FastAPI sudah dijalankan pada `http://127.0.0.1:8000`.
- Artefak dataset, feature matrix, label K-Means, label Hierarchical, dan metrik tersedia di root repository.

## Menjalankan lokal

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

Buka URL Vite yang ditampilkan (umumnya `http://localhost:5173`). Konfigurasi Vite meneruskan `/api` dan `/health` ke backend lokal.

## Konfigurasi

- `VITE_API_BASE_URL`: kosong untuk memakai same-origin/proxy Vite; isi URL API hanya pada deployment yang memang memerlukan origin berbeda.
- `VITE_API_PROXY_TARGET`: target proxy pada development (default `http://127.0.0.1:8000`).
- `TMDB_BEARER_TOKEN`: opsional, hanya di environment backend FastAPI. Jangan pernah menyimpan TMDB token pada variabel `VITE_*`, karena variabel tersebut akan masuk ke bundle browser.

## Fitur

- Dashboard ringkasan dataset dan profil cluster.
- Katalog 4.563 judul dengan pencarian, filter, sorting, dan paginasi.
- Profil K-Means dan Hierarchical dari label penelitian yang sudah divalidasi.
- Perbandingan metrik K=3 dan Adjusted Rand Index.
- Rekomendasi berdasarkan cosine similarity pada matriks fitur 53 dimensi dalam cluster yang sama.
- Poster TMDB opsional melalui backend; semua fitur data tetap berjalan tanpa token.

## Batasan

- React hanya menampilkan hasil clustering kanonis; frontend tidak membuat label cluster sendiri.
- Label K-Means berasal dari `results/kmeans_results.csv`.
- Label Hierarchical berasal dari eksperimen AgglomerativeClustering K=3, Ward linkage, Euclidean distance, seluruh 4.563 observasi.
- Skor kemiripan yang dipetakan ke 0–100 bukan probabilitas.
- Poster hanya lapisan visual dan bukan fitur model.
