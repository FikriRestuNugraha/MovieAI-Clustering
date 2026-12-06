# Poster Manifest Patch (TMDB Alias Review)

Dokumen ini menjelaskan proses review kandidat poster untuk 131 record yang sebelumnya berstatus `not_found` pada `data/processed/poster_manifest.csv`. Pembaruan follow-up menambahkan kandidat yang poster-nya berhasil ditemukan tanpa mengubah approval secara otomatis.

## File yang disediakan

- `data/processed/poster_manifest_patch_template.csv`: 130 kandidat yang memiliki URL poster TMDB. Semua baris dimulai dengan `approval=NO`.
- `data/processed/poster_alias_review_queue.csv`: daftar review lengkap untuk 131 record beserta kandidat, jenis media, tahun, URL poster, dan catatan risiko.
- `data/processed/poster_alias_manual_review.csv`: daftar manual awal. Gunakan `data/processed/poster_alias_manual_review_v2_reconciled.csv` untuk ringkasan follow-up lima kasus manual terbaru.
- `data/processed/poster_alias_followup_resolution.csv`: status kandidat dan tindak lanjut terbaru untuk lima kasus khusus.
- `api/apply_poster_manifest_patch.py`: skrip untuk menerapkan hanya baris yang sudah disetujui.

## Prosedur review

1. Cocokkan judul sumber dengan judul kandidat TMDB. Alias atau transliterasi boleh berbeda, tetapi identitas karya harus sama.
2. Periksa jenis media: `Movie` harus cocok dengan kandidat `movie`; `Series` harus cocok dengan kandidat `tv`.
3. Periksa tahun rilis dan poster yang ditampilkan pada tautan TMDB. Perbedaan tahun harus dapat dijelaskan oleh metadata dataset (misalnya tahun musim/episode) sebelum disetujui.
4. Buka poster kandidat dan pastikan gambar benar-benar milik judul yang dimaksud, bukan judul mirip atau waralaba umum.
5. Ubah `approval` menjadi `YES` hanya untuk baris yang sudah diperiksa manual. Biarkan semua kandidat yang belum pasti sebagai `NO`.

**Jangan** menyetujui kandidat secara otomatis hanya karena URL poster dapat diakses.

Kasus khusus yang harus tetap ditinjau:
- `IMDB_0290 — Daredevil (2004)`: kandidat `Marvel's Daredevil` (TMDB TV 61889) memiliki poster, tetapi serial tersebut pertama tayang pada 2015. Tahun sumber 2004 belum terjelaskan; kandidat tetap `NO`.
- `IMDB_1224 — Scream (2004)`: kandidat `Scream: The TV Series` (TMDB TV 62823) memiliki poster, tetapi serial tersebut pertama tayang pada 2015. Tahun sumber 2004 belum terjelaskan; kandidat tetap `NO`.
- `IMDB_2999 — Aurora Teagarden Mysteries (1978)`: Hallmark menyajikannya sebagai kumpulan film TV individual, bukan satu serial TV tunggal. Jangan memilih satu film secara acak atau mengambil gambar pihak ketiga sebagai URL TMDB. Biarkan `not_found` sampai model data diputuskan.
- `IMDB_3573 — Tra(sgre)dire (2000)`: identitas benar adalah `Cheeky` (TMDB movie 22705), original title sama, tahun 2000. poster_path ditemukan dan URL merespons HTTP 200. Baris kandidat sudah ditambahkan; approval tetap `NO` sampai review visual dicatat.
- `IMDB_4153 — Power Rangers: Dino Fury (2021)`: TMDB TV 2328 Season 28 bernama `Dino Fury (1)`, tayang 2021-02-19. Poster season ditemukan dan URL merespons HTTP 200. Gunakan poster season, bukan poster generik parent. Approval tetap `NO` sampai review visual dicatat.

Dua kasus Daredevil dan Scream sudah tercatat dalam 130 kandidat, tetapi wajib tetap `NO` karena konflik tahun. Aurora Teagarden adalah satu-satunya dari 131 record khusus ini yang belum memiliki kandidat poster TMDB yang aman.

## Menjalankan skrip

Dari root repository, aktifkan virtual environment dan pastikan pandas terpasang. Jalankan:

```powershell
python api/apply_poster_manifest_patch.py --manifest data/processed/poster_manifest.csv --patch data/processed/poster_manifest_patch_template.csv --output data/processed/poster_manifest_patched.csv
```

Skrip hanya membaca manifest sumber dan template patch. Skrip akan:

- memeriksa kolom wajib dan duplikasi `source_id`;
- menerapkan hanya baris dengan `approval=YES`;
- memvalidasi bahwa record sumber masih `not_found`;
- memastikan jenis media dan URL poster TMDB sesuai format yang diharapkan;
- menulis hasil ke `poster_manifest_patched.csv`, tanpa menimpa manifest asli.

Jika tidak ada baris yang disetujui, skrip tidak membuat file output. Template saat ini berisi 130 kandidat dan seluruhnya masih `approval=NO`. Poster path yang tersedia atau HTTP 200 hanya membuktikan aset dapat diakses, bukan bahwa identitas poster sudah disetujui. Pemeriksaan visual dan pemeriksaan konflik tahun tetap menjadi tanggung jawab reviewer.

## Setelah output dibuat

Bandingkan jumlah record dan status `found/not_found`, uji URL poster, lalu jalankan tes API/frontend yang relevan. Jangan mengganti `poster_manifest.csv` di branch utama sebelum hasil patch ditinjau dan disetujui.
