# BAB I. PENDAHULUAN

> **Status:** draf awal. Ruang lingkup MovieAI mengikuti dataset dan struktur repositori saat ini. Cocokkan kembali dengan keputusan dosen/kelompok mengenai studi kasus resmi pada lembar pembagian tugas terbaru sebelum laporan dikumpulkan.

## 1.1 Latar Belakang

Perkembangan layanan hiburan digital membuat katalog film dan serial televisi semakin beragam. Setiap judul memiliki karakteristik yang berbeda, antara lain jenis konten, genre, durasi, rating penonton, dan klasifikasi usia. Ketika jumlah judul semakin banyak, pemeriksaan satu per satu menjadi kurang praktis untuk memahami pola karakteristik konten secara menyeluruh.

Salah satu pendekatan yang dapat digunakan untuk menemukan pola tanpa label kelompok awal adalah *Unsupervised Learning*. Salah satu teknik di dalamnya ialah *clustering*, yaitu pengelompokan objek berdasarkan kemiripan karakteristik. Hasil pengelompokan dapat membantu menggambarkan struktur data dan menunjukkan judul-judul yang memiliki karakteristik relatif serupa. Penelitian tentang katalog film dan serial Netflix telah menerapkan K-Means maupun Agglomerative Hierarchical Clustering untuk mengeksplorasi pola konten, meskipun hasil dan konsistensi pelaporannya perlu ditelaah secara kritis (Andrew, 2023; Hayadi & Priyanto, 2025).

Proyek MovieAI menerapkan dua pendekatan clustering, yaitu K-Means dan Agglomerative Hierarchical Clustering, pada metadata film dan series. Fitur yang direncanakan meliputi rating penonton (`audience_rating`), durasi dalam menit (`duration_minutes`), genre (`genres`), klasifikasi usia (`age_rating`), dan jenis konten (`content_type`). Rating dan durasi merupakan fitur numerik, sedangkan genre, klasifikasi usia, dan jenis konten merupakan fitur kategorikal. Genre juga dapat memuat lebih dari satu label pada satu judul. Oleh karena itu, sebelum pemodelan dilakukan, data perlu diperiksa dan ditransformasikan agar dapat direpresentasikan secara numerik dengan tetap mempertimbangkan makna setiap atribut.

K-Means membentuk sejumlah cluster dengan memperbarui pusat cluster (centroid) dan menempatkan setiap observasi ke pusat terdekat. Sebaliknya, pendekatan agglomerative membangun struktur hierarkis dengan menggabungkan cluster secara bertahap berdasarkan ukuran jarak dan metode *linkage*. Kedua pendekatan tersebut memiliki karakteristik dan kebutuhan komputasi yang berbeda. Penelitian Hayadi dan Priyanto (2025), misalnya, menggunakan K-Means pada 5.185 film dan membangun dendrogram hierarchical pada sampel 1.000 film; perbedaan ukuran data tersebut menjadi catatan penting ketika membandingkan hasil dua metode. Andrew (2023) juga membahas kedua metode pada data film dan series, tetapi terdapat ketidakkonsistenan pelaporan jumlah cluster dan visualisasi yang perlu diperhatikan.

Agar perbandingan dalam MovieAI dapat dipertanggungjawabkan, kedua algoritma perlu menerima baris observasi dan matriks fitur hasil preprocessing yang sama. Encoding kategori, penskalaan fitur numerik, ukuran jarak, parameter algoritma, serta dasar evaluasi harus didokumentasikan. Kualitas cluster dapat ditinjau menggunakan metrik internal seperti Silhouette Score, Davies-Bouldin Index, dan Calinski-Harabasz Index, lalu dilengkapi dengan pemeriksaan profil setiap cluster. Karena dataset tidak memiliki label cluster kebenaran (*ground truth*), evaluasi klasifikasi seperti accuracy, precision, recall, dan confusion matrix tidak menjadi dasar utama.

Dengan demikian, proyek MovieAI diarahkan untuk mengeksplorasi struktur kemiripan metadata film dan series serta membandingkan hasil K-Means dan Agglomerative Hierarchical Clustering secara terukur. Cluster yang dihasilkan tidak dimaksudkan sebagai peringkat film terbaik atau terburuk, dan tidak otomatis merupakan rekomendasi personal kepada pengguna. Interpretasi dibatasi pada karakteristik atribut yang digunakan dalam proses pengelompokan.

## 1.2 Rumusan Masalah

1. Bagaimana memeriksa dan menyiapkan data film dan series yang memiliki atribut numerik dan kategorikal agar dapat digunakan dalam proses clustering?
2. Bagaimana menerapkan K-Means untuk mengelompokkan film dan series berdasarkan rating penonton, durasi, genre, klasifikasi usia, dan jenis konten?
3. Bagaimana menerapkan Agglomerative Hierarchical Clustering dan menggambarkan proses penggabungan cluster melalui dendrogram?
4. Bagaimana membandingkan kedua algoritma dengan menggunakan baris observasi, matriks fitur, dan metrik evaluasi yang setara?
5. Karakteristik apa yang dapat diinterpretasikan dari cluster film dan series yang terbentuk?

## 1.3 Tujuan Proyek

1. Memeriksa kualitas dataset film dan series serta mendokumentasikan sumber data, struktur kolom, dan proses pembersihannya.
2. Menyiapkan fitur numerik dan kategorikal melalui preprocessing, encoding, serta penskalaan yang sesuai.
3. Menerapkan K-Means dan menentukan kandidat jumlah cluster berdasarkan prosedur evaluasi yang terdokumentasi.
4. Menerapkan Agglomerative Hierarchical Clustering serta menyajikan struktur penggabungan melalui dendrogram.
5. Membandingkan hasil kedua algoritma pada data dan representasi fitur yang sama.
6. Menginterpretasikan karakteristik cluster dan menyajikan hasilnya melalui tabel, visualisasi, serta demo MovieAI.

## 1.4 Manfaat Proyek

**Manfaat akademis:** menjadi sarana penerapan konsep Unsupervised Learning, preprocessing data campuran, clustering, dan evaluasi internal.

**Manfaat pengolahan data:** menghasilkan dataset terstruktur beserta dokumentasi tahapan pembersihan dan transformasi yang dapat ditinjau ulang.

**Manfaat penyajian informasi:** membantu pembaca memahami pola kemiripan metadata melalui profil cluster, grafik, dan demo.

Manfaat tersebut terbatas pada eksplorasi metadata. Proyek ini tidak mengukur kepuasan pengguna, kualitas artistik film, maupun efektivitas rekomendasi personal.

## 1.5 Batasan Masalah

1. Objek analisis adalah judul film dan series yang tersedia pada dataset kerja kelompok.
2. Fitur yang direncanakan untuk clustering adalah `audience_rating`, `duration_minutes`, `genres`, `age_rating`, dan `content_type`.
3. Kolom identitas seperti `source_id` dan `title` dipertahankan untuk pelacakan serta interpretasi, bukan dimasukkan sebagai fitur perhitungan jarak.
4. K-Means dan Agglomerative Hierarchical Clustering dibandingkan menggunakan baris data dan matriks fitur yang sama. Jika keterbatasan komputasi mengharuskan sampling, sampel yang sama digunakan untuk kedua metode dan aturan sampling dicantumkan.
5. Evaluasi mengutamakan metrik internal clustering dan interpretasi profil cluster. Nomor cluster bersifat label dan tidak menunjukkan peringkat.
6. Sumber dataset, lisensi, definisi rating, sistem klasifikasi usia, dan aturan normalisasi durasi series harus diverifikasi dari sumber asal sebelum laporan difinalisasi.
7. Hasil eksperimen, nilai metrik, jumlah cluster, dan nama profil cluster belum ditetapkan dalam Bab I ini dan hanya boleh ditulis setelah hasil notebook tervalidasi.

## 1.6 Sistematika Penulisan

Laporan disusun menjadi delapan bagian. Bab I memuat latar belakang, rumusan masalah, tujuan, manfaat, dan batasan proyek. Bab II menjelaskan konsep AI, Machine Learning, Unsupervised Learning, clustering, preprocessing, K-Means, Agglomerative Hierarchical Clustering, dan evaluasi. Bab III berisi review enam jurnal ilmiah. Bab IV menjelaskan dataset, tahapan simulasi, hasil eksperimen, serta tabel dan visualisasi. Bab V membahas hasil, keterkaitannya dengan teori, dan faktor yang memengaruhi performa. Bab VI berisi kesimpulan dan saran. Bab VII memuat dokumentasi kegiatan atau tautan video. Bab VIII menjelaskan pembagian tugas serta status kontribusi anggota.

## Referensi yang digunakan pada Bab I

- Andrew, N. (2023). Clustering data film dan series Netflix menggunakan metode K-Means dan Agglomerative Hierarchical Clustering. *Jurnal Komputer dan Informatika, 18*(1), 54–62.
- Hayadi, B. H., & Priyanto, E. (2025). Clustering Netflix shows based on features using K-means and hierarchical algorithms to identify content patterns. *International Journal for Applied Information Management, 5*(2), 98–110. https://doi.org/10.47738/ijaim.v5i2.102
- Suarna, N., Hidayah, N., & Prihartono, W. (2023). Pengelompokan data film pada Netflix menggunakan algoritma K-Means Clustering. *JATI (Jurnal Mahasiswa Teknik Informatika), 7*(6), 3834–3842. https://doi.org/10.36040/jati.v7i6.8231
