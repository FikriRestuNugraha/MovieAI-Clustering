# Data Dictionary — MovieAI-Clustering

Dokumentasi ini menjelaskan spesifikasi dataset hasil pembersihan dan eksplorasi data (`data/processed/movies_clean.csv`) untuk proyek pengelompokan film dan serial televisi (*MovieAI-Clustering*, Kelompok 3 — FTTK UMRAH).

## 1. Informasi Umum Dataset
- **Nama Dataset Sumber:** IMDB Most Popular Films and Series (Mazen Ramadan)
- **Tautan Sumber:** https://www.kaggle.com/datasets/mazenramadan/imdb-most-popular-films-and-series
- **File Dataset Bersih:** `data/processed/movies_clean.csv`
- **Jumlah Baris Awal:** 6.178 baris
- **Jumlah Baris Akhir:** 4.563 baris (73,86% dipertahankan; 1.615 baris dihapus)
- **Jumlah Kolom:** 9 kolom (5 fitur utama *clustering* dan 4 kolom metadata)
- **Nilai Kosong (*Missing Values*):** 0 sel (`NaN`)
- **Rentang Pengenal Unik (`source_id`):** `IMDB_0001` hingga `IMDB_4563`

---

## 2. Spesifikasi Kontrak 9 Kolom

| No | Nama Kolom | Peran | Tipe Data | Deskripsi & Aturan Validasi | Contoh Nilai |
| :--- | :--- | :--- | :--- | :--- | :--- |
| 1 | `source_id` | Metadata | `string` | Pengenal unik berurutan format 4 digit (`IMDB_0001` s.d. `IMDB_4563`), bebas duplikasi. | `IMDB_0001` |
| 2 | `title` | Metadata | `string` | Judul resmi film atau serial televisi (spasi berlebih di awal/akhir telah dibersihkan). | `No Time to Die` |
| 3 | `audience_rating` | Fitur *Clustering* | `float64` | Skor penilaian penonton IMDb pada skala `1.0` hingga `10.0`. | `7.6` |
| 4 | `duration_minutes` | Fitur *Clustering* | `float64` | Durasi tayangan dalam satuan menit (per film untuk `Film`, dan per episode untuk `Series`). | `163.0` |
| 5 | `genres` | Fitur *Clustering* | `string` | Label genre film/serial yang dipisahkan koma untuk pemecahan multi-label pada tahap *encoding*. | `Action, Adventure, Thriller` |
| 6 | `age_rating` | Fitur *Clustering* | `string` | Klasifikasi batas usia penayangan resmi (*certificate*), termasuk kategori eksplisit seperti `Not Rated` dan `Unrated`. | `PG-13` |
| 7 | `content_type` | Fitur *Clustering* | `string` | Jenis format tayangan, terdiri atas dua kategori valid: `Film` dan `Series`. | `Film` |
| 8 | `source_name` | Metadata | `string` | Nama sumber katalog dataset untuk keterlacakan data. | `Kaggle - IMDB Most Popular Films and Series` |
| 9 | `source_url` | Metadata | `string` | Tautan URL spesifik halaman dataset sumber di Kaggle. | `https://www.kaggle.com/datasets/mazenramadan/imdb-most-popular-films-and-series` |

---

## 4. Ringkasan Aturan Pembersihan & Audit Data
1. **Deduplikasi (`1.150` baris identik dihapus):** Hanya baris yang 100% identik di seluruh kolom yang dihapus. Tiga kelompok kemiripan parsial diaudit secara individual: *Dynasty (2015)* (2 baris) dan *Twin Peaks (2017)* (2 baris) dipertahankan karena memiliki atribut penilaian/katalog berbeda dan lengkap, sedangkan *Ghosts (2021)* menyisakan 1 baris karena pasangan lainnya tereliminasi saat pembersihan `Duration` kosong.
2. **Validasi Rating & Durasi:** Baris dengan nilai `Rate` non-numerik (`153` baris) dan `Duration` kosong (`121` baris) dihapus.
3. **Normalisasi Durasi `Series` (Audit 27 Kasus > 120 Menit):** Sebanyak `25` entri `Series` dengan pencatatan durasi kumulatif dinormalisasi menggunakan rumus `Duration / Episodes` karena memenuhi syarat `Episodes > 1` dan rata-rata hasil $\ge 15$ menit/episode. Dua entri dipertahankan di atas 120 menit karena valid sebagai durasi tayangan tunggal/sesi langsung (*Blue Murder* dan *Critical Role*).
4. **Filter Klasifikasi Usia (`191` baris dihapus):** Baris tanpa nilai `Certificate` (`NaN`) dihapus sehingga menyisakan tepat **4.563 baris bersih** (selisih `+4` baris dibanding target estimasi awal `4.559` baris karena dipertahankannya entri valid pada audit duplikat parsial dan durasi `Series`).
