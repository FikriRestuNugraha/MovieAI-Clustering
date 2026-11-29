# Data Dictionary — MovieAI Clustering

## 1. Asal-Usul & Metadata Dataset Mentah
- **Nama Dataset:** IMDB Most Popular Films and Series
- **Tautan Sumber Dataset:** https://www.kaggle.com/datasets/mazenramadan/imdb-most-popular-films-and-series
- **Pemilik / Author Dataset:** Mazen Ramadan (`mazenramadan`)
- **Tanggal Pengambilan Data:** November 2026
- **Lisensi Dataset:** CC0: Public Domain
- **Ringkasan Ukuran Data:** Dataset mentah terdiri dari **6.178 baris**. Setelah melalui tahap pembersihan dan validasi, dihasilkan **4.563 baris** bersih (`73,86%` dari data awal) dengan `0 missing values`.

---

## 2. Struktur Kolom Dataset (`data/processed/movies_clean.csv`)

Dataset bersih disusun mengikuti kontrak 9 kolom yang terbagi menjadi **5 fitur utama clustering** dan **4 kolom identitas/metadata**.

### A. Fitur Utama Clustering (5 Kolom)
Digunakan sebagai variabel input pada pemodelan K-Means dan Hierarchical Clustering:

| Nama Kolom | Tipe Data | Pengertian | Contoh Nilai |
| :--- | :--- | :--- | :--- |
| `audience_rating` | `float64` | Skor penilaian rata-rata penonton pada skala `0.0` hingga `10.0`. | `7.3`, `8.8` |
| `duration_minutes` | `float64` | Durasi tayangan yang telah diseragamkan dalam satuan **menit** (durasi tayang untuk `Movie`, atau rata-rata durasi per episode untuk `Series`). | `115.0`, `45.0` |
| `genres` | `object` (string) | Kategori genre tayangan yang diseragamkan dengan pemisah tanda titik koma (`;`). | `Drama; Romance`, `Action; Adventure` |
| `age_rating` | `object` (string) | Klasifikasi batas usia penonton sesuai label asli (kategori `Not Rated` dan `Unrated` tetap dipertahankan sebagai kategori terpisah, bukan nilai kosong). | `R`, `PG-13`, `TV-MA`, `Not Rated` |
| `content_type` | `object` (string) | Jenis format konten tayangan (`Movie` atau `Series`). | `Movie`, `Series` |

### B. Kolom Identitas & Metadata (4 Kolom — Bukan Fitur Clustering)
Dipertahankan untuk keperluan pelacakan data (*traceability*) dan interpretasi hasil klaster, tidak dimasukkan ke dalam perhitungan jarak algoritma clustering:

| Nama Kolom | Tipe Data | Pengertian | Contoh Nilai |
| :--- | :--- | :--- | :--- |
| `source_id` | `object` (string) | Pengenal unik (*primary key*) untuk setiap baris tayangan bersih. | `IMDB_00001`, `IMDB_00002` |
| `title` | `object` (string) | Judul resmi tayangan beserta tahun rilisnya. | `Inception (2010)`, `Dynasty (2015)` |
| `source_name` | `object` (string) | Nama katalog sumber dataset asal. | `Kaggle IMDb Dataset` |
| `source_url` | `object` (string) | Tautan sumber katalog dataset asal. | `https://www.kaggle.com/datasets/mazenramadan/imdb-most-popular-films-and-series` |

---

## 3. Aturan Pembersihan & Evaluasi Data

1. **Penghapusan Duplikat Identik (`drop_duplicates()`):**
   Penghapusan duplikat hanya diterapkan pada baris yang **100% identik di seluruh kolom** (menghapus `1.150` baris duplikat). Tiga pasang data yang memiliki `Name`, `Date`, dan `Type` sama tetapi berbeda pada atribut lainnya (`Dynasty`, `Ghosts`, dan `Twin Peaks`) tetap dipertahankan, sementara entri `Ghosts` yang tidak lengkap (`NaN`) tersaring secara otomatis pada tahap pembersihan nilai kosong.
2. **Normalisasi Durasi `Movie` dan `Series`:**
   Seluruh nilai durasi distandarkan ke satuan **menit**. Untuk `Series` yang mencatat durasi di atas `120` menit, nilai durasi dibagi dengan jumlah `Episodes` **hanya jika** rata-rata durasi per episode bernilai minimal `15` menit (`avg_per_ep >= 15`). Aturan ini mengonversi entri yang mencatat total durasi satu musim menjadi durasi per episode, sekaligus menjaga tayangan yang memang berdurasi panjang per episode (seperti *Critical Role* berdurasi 180 menit per episode).
3. **Penanganan Nilai Kosong (`Missing Values`):**
   Baris dengan status `'No Rate'`, rating di luar rentang `0–10`, serta nilai kosong (`NaN`) pada kolom `Duration`, `Certificate`, atau `Genre` dihapus sehingga dataset akhir bersih sepenuhnya (`0 NaN`).

### Tabel Evaluasi Pembersihan Data

| Tahap Pemrosesan | Jumlah Baris | Baris Dihapus | % Dipertahankan (dari Awal) | Keterangan |
| :--- | :---: | :---: | :---: | :--- |
| Data mentah awal | 6.178 | - | 100,00% | Dataset mentah sebelum pembersihan |
| Setelah hapus duplikat identik (semua kolom) | 5.028 | 1.150 | 81,39% | Menghapus baris duplikat 100% identik di seluruh kolom |
| Setelah hapus `'No Rate'` & validasi skala 0–10 | 4.875 | 153 | 78,91% | Menghapus entri tanpa skor rating penonton |
| Setelah hapus `Duration` kosong (`NaN`) | 4.754 | 121 | 76,95% | Menghapus entri tanpa informasi durasi |
| Setelah normalisasi durasi total musim `Series` | 4.754 | 0 | 76,95% | Konversi total durasi musim menjadi durasi per episode (`≥ 15` menit) |
| **Data akhir (`movies_clean.csv`)** | **4.563** | **191** | **73,86%** | Menghapus entri dengan `Certificate` atau `Genre` kosong (`NaN`) |
