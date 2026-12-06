# Poster Manifest Patch (TMDB Alias Review)

Dokumen ini menjelaskan proses review kandidat poster untuk 131 record yang sebelumnya berstatus `not_found` pada `data/processed/poster_manifest.csv`.

## File yang disediakan

- `data/processed/poster_manifest_patch_template.csv`: 128 kandidat yang memiliki URL poster TMDB. Semua baris dimulai dengan `approval=NO`.
- `data/processed/poster_alias_review_queue.csv`: daftar review lengkap untuk 131 record beserta kandidat, jenis media, tahun, URL poster, dan catatan risiko.
- `data/processed/poster_alias_manual_review.csv`: tiga kasus yang belum aman untuk diterapkan otomatis.
- `api/apply_poster_manifest_patch.py`: skrip untuk menerapkan hanya baris yang sudah disetujui.

## Prosedur review

1. Cocokkan judul sumber dengan judul kandidat TMDB. Alias atau transliterasi boleh berbeda, tetapi identitas karya harus sama.
2. Periksa jenis media: `Movie` harus cocok dengan kandidat `movie`; `Series` harus cocok dengan kandidat `tv`.
3. Periksa tahun rilis dan poster yang ditampilkan pada tautan TMDB. Perbedaan tahun harus dapat dijelaskan oleh metadata dataset (misalnya tahun musim/episode) sebelum disetujui.
4. Buka poster kandidat dan pastikan gambar benar-benar milik judul yang dimaksud, bukan judul mirip atau waralaba umum.
5. Ubah `approval` menjadi `YES` hanya untuk baris yang sudah diperiksa manual. Biarkan semua kandidat yang belum pasti sebagai `NO`.

**Jangan** menyetujui tiga kasus di file manual review secara otomatis. `Tra(sgre)dire` sudah diidentifikasi sebagai `Cheeky` (TMDB ID 22705), tetapi URL poster belum tersedia pada hasil audit ini. `Aurora Teagarden Mysteries` merupakan waralaba film TV, sedangkan record sumber bertipe Series. `Power Rangers: Dino Fury` belum memperoleh kandidat poster spesifik; jangan gunakan poster Power Rangers generik.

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

Jika tidak ada baris yang disetujui, skrip tidak membuat file output. Pemeriksaan skrip tidak menggantikan review visual poster oleh manusia.

## Setelah output dibuat

Bandingkan jumlah record dan status `found/not_found`, uji URL poster, lalu jalankan tes API/frontend yang relevan. Jangan mengganti `poster_manifest.csv` di branch utama sebelum hasil patch ditinjau dan disetujui.
