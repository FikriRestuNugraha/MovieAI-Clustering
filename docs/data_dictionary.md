# Data Dictionary — MovieAI-Clustering

Dokumentasi ini menjelaskan kontrak dataset bersih `data/processed/movies_clean.csv` yang digunakan pada proyek pengelompokan film dan serial (*MovieAI-Clustering*, Kelompok 3).

## 1. Informasi Umum dan Provenance

- **Nama dataset sumber:** IMDb Most Popular Films and Series.
- **Pengunggah yang tercantum:** Mazen Ramadan.
- **Tautan sumber:** https://www.kaggle.com/datasets/mazenramadan/imdb-most-popular-films-and-series
- **Lisensi pada listing Kaggle:** metadata publik yang terindeks mencatat **CC0: Public Domain**. Catat bukti label lisensi yang tampil pada halaman Kaggle saat dataset diambil dan verifikasi ulang sebelum distribusi. Karena dataset memuat metadata yang bersumber dari IMDb, label CC0 dari pengunggah Kaggle tidak dengan sendirinya memastikan seluruh elemen pihak ketiga bebas dari hak atau ketentuan lain; penggunaan dan redistribusi tetap perlu mematuhi ketentuan sumber asal.
- **Tanggal pengambilan:** November 2026, sesuai catatan proyek. Simpan bukti tanggal unduh atau metadata sumber bila tersedia.
- **File mentah:** `data/raw/imdb.csv` (6.178 baris dan 14 kolom); file ini sudah tersedia pada branch EDA. Notebook otomatis mencari `data/raw/imdb_raw.csv` terlebih dahulu, kemudian `data/raw/imdb.csv`. Pada Google Colab, notebook tetap menyediakan opsi unggah CSV jika file tidak ditemukan.
- **File bersih:** `data/processed/movies_clean.csv`.
- **Jumlah baris mentah yang tercatat:** 6.178 baris.
- **Jumlah baris bersih pada snapshot ini:** 4.563 baris (73,86% dipertahankan; 1.615 baris dihapus).
- **Jumlah kolom:** 9 (5 fitur clustering dan 4 metadata).
- **Missing value pada file final yang dijelaskan:** 0.
- **Rentang ID:** `IMDB_0001` sampai `IMDB_4563`.

## 2. Kontrak 9 Kolom

| No. | Nama kolom | Peran | Tipe data | Deskripsi dan aturan | Contoh |
|---:|---|---|---|---|---|
| 1 | `source_id` | Metadata | string | ID unik berurutan untuk menghubungkan data asli dengan label cluster. Tidak digunakan sebagai fitur jarak. | `IMDB_0001` |
| 2 | `title` | Metadata | string | Judul katalog beserta tahun rilis jika tersedia. | `No Time to Die (2021)` |
| 3 | `content_type` | Fitur clustering | string | Jenis konten yang diseragamkan menjadi `Movie` atau `Series`. | `Movie` |
| 4 | `audience_rating` | Fitur clustering | float | Rating penonton pada skala 0–10 sesuai data sumber yang lolos validasi. | `7.6` |
| 5 | `duration_minutes` | Fitur clustering | float | Durasi dalam menit. Untuk Series, nilai tertentu mungkin telah disesuaikan menggunakan aturan heuristik pada bagian cleaning; makna durasi per episode tidak dijamin oleh dokumentasi sumber. | `163.0` |
| 6 | `genres` | Fitur clustering | string | Satu atau lebih genre, dipisahkan dengan titik koma dan spasi (`; `) agar dapat diproses sebagai multi-label. | `Action; Adventure; Thriller` |
| 7 | `age_rating` | Fitur clustering | string | Klasifikasi usia/certificate. Kategori seperti `Not Rated` dan `Unrated` dipertahankan sebagai kategori berbeda. | `PG-13` |
| 8 | `source_name` | Metadata | string | Nama katalog sumber untuk keterlacakan. | `Kaggle - IMDB Most Popular Films and Series` |
| 9 | `source_url` | Metadata | string | URL spesifik halaman dataset sumber. | https://www.kaggle.com/datasets/mazenramadan/imdb-most-popular-films-and-series |

## 3. Fitur dan Metadata

**Fitur yang dipakai untuk clustering:**
- `content_type`
- `audience_rating`
- `duration_minutes`
- `genres`
- `age_rating`

**Kolom metadata yang tidak boleh masuk matriks fitur:**
- `source_id`
- `title`
- `source_name`
- `source_url`

`source_id` wajib tetap disertakan pada file hasil clustering agar label cluster dapat dipasangkan kembali ke judul yang benar.

## 4. Ringkasan Aturan Cleaning dan Audit

1. **Duplikasi identik:** 1.150 baris identik dihapus. Tiga pasangan yang memiliki judul, tahun, dan jenis konten sama diperiksa atributnya. Dynasty (2015) dan Twin Peaks (2017) dipertahankan karena atribut lain berbeda. Pada pasangan Ghosts (2021), baris yang memiliki Duration kosong tereliminasi saat pembersihan nilai kosong.
2. **Validasi rating:** setelah deduplikasi, 153 baris dengan Rate nonnumerik/tidak valid tereliminasi pada tahap validasi rating. Nilai rating yang dipakai harus berada pada rentang 0–10.
3. **Durasi kosong:** 121 baris dengan Duration kosong dihapus.
4. **Audit durasi Series:** 27 baris Series dengan Duration di atas 120 menit ditemukan pada data mentah; enam baris gugur pada filter sebelumnya sehingga 21 baris masuk audit normalisasi.
5. **Normalisasi heuristik:** 19 dari 21 baris dibagi dengan Episodes karena memenuhi Episodes > 1 dan Duration / Episodes sedikitnya 15 menit. Dua baris dipertahankan karena hasil pembagiannya di bawah ambang batas:
   - **Blue Murder:** output audit notebook menunjukkan 138 menit / 19 episode = sekitar 7,26 menit.
   - **Critical Role:** output audit notebook menunjukkan 180 menit / 295 episode = sekitar 0,61 menit.
   
   Angka tersebut adalah nilai yang tercatat pada output audit notebook yang diperiksa. Karena skema Duration untuk Series tidak dijelaskan secara eksplisit oleh sumber, keputusan ini harus dilaporkan sebagai heuristik dan keterbatasan, bukan sebagai kebenaran metadata.
6. **Certificate dan Genre kosong:** baris tanpa klasifikasi usia atau genre dihapus. Output audit notebook menunjukkan 191 baris terhapus pada tahap akhir.
7. **Dataset akhir:** 4.563 baris dan 9 kolom; source_id unik; tidak ada missing value pada kolom final.

## 5. Catatan Konsistensi dan Reproduksi

- Jalankan notebook `notebooks/01_data_understanding.ipynb` dari awal hingga akhir.
- Notebook membentuk satu DataFrame final bernama `df_final` dan hanya mengekspor dataset dari DataFrame tersebut.
- File hasil harus memiliki urutan kolom sesuai tabel kontrak.
- Jenis konten harus `Movie` atau `Series`.
- Genre harus dipisahkan dengan titik koma, bukan koma.
- `source_name` dan `source_url` harus konsisten pada semua baris.
- Jika jumlah baris atau aturan cleaning berubah, perbarui notebook, CSV, data dictionary, hasil preprocessing, K-Means, AHC, dan laporan secara berurutan.
- Jangan menyalin angka audit lama jika output eksekusi terbaru berubah. Simpan tanggal, commit, dan bukti output yang digunakan.