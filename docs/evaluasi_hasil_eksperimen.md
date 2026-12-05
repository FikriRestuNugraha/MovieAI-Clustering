# Evaluasi Hasil Eksperimen Metodologi MovieAI

> Status: evaluasi awal berdasarkan keluaran notebook yang telah dijalankan secara lokal. Angka perlu dicocokkan kembali dengan CSV hasil eksperimen sebelum laporan akhir atau keputusan model dipublikasikan.

## 1. Tujuan evaluasi

Evaluasi ini meninjau eksperimen tambahan pada branch `research/methodology-audit`. Fokus penelitian adalah pengelompokan film dan serial berdasarkan rating penonton, durasi, genre, dan rating usia, dengan K-Means serta Agglomerative Hierarchical (Ward).

Eksperimen tidak mengganti artefak produksi. Label dan matriks fitur produksi tetap dipertahankan sampai keputusan metodologi disetujui.

## 2. Pemeriksaan kualitas data

Hasil audit lokal yang dilaporkan:

| Pemeriksaan | Hasil |
|---|---:|
| Jumlah data | 4.563 |
| ID unik | 4.563 |
| ID duplikat | 0 |
| Missing value | 0 |
| Durasi tidak positif | 0 |
| Movie | 3.327 |
| Series | 1.236 |
| Series dengan durasi tercatat >120 menit | 2 |

Dua data Series yang perlu pemeriksaan semantik durasi adalah **Blue Murder (1976)** (138 menit) dan **Critical Role (2019)** (180 menit). Keduanya tidak dihapus. Uji sensitivitas dengan dan tanpa dua baris tersebut menunjukkan ARI 0,9949 untuk K-Means dan 0,9507 untuk Hierarchical. Perubahan partisi relatif kecil pada uji ini.

**Batasan:** arti kolom durasi pada data Series belum diverifikasi terhadap sumber asli. Karena itu, hindari menyebut nilai tersebut sebagai durasi episode atau durasi keseluruhan serial sebelum definisinya dipastikan.

## 3. Pemilihan jumlah cluster

Notebook menguji K=2 sampai K=10. Silhouette tertinggi yang dilaporkan untuk eksperimen empat variabel adalah:

| Subset | Algoritma | K dengan Silhouette tertinggi | Silhouette |
|---|---|---:|---:|
| Movie | K-Means | 2 | 0,2030 |
| Movie | Hierarchical | 2 | 0,1716 |
| Series | K-Means | 7 | 0,2187 |
| Series | Hierarchical | 6 | 0,2084 |

Nilai di atas merupakan hasil model empat variabel sebelum alternatif tanpa `age_rating` dipilih ulang. Silhouette tertinggi adalah petunjuk, bukan satu-satunya dasar penentuan K.

### Alternatif tanpa fitur age_rating

Setelah `age_rating` dikeluarkan dan K dipilih ulang, hasil terbaik yang dilaporkan berubah menjadi:

| Subset | Algoritma | K terpilih berdasarkan Silhouette | Silhouette | Davies–Bouldin | Calinski–Harabasz |
|---|---|---:|---:|---:|---:|
| Movie | K-Means | 2 | 0,2528 | 1,4025 | 1.471,1748 |
| Movie | Hierarchical | 2 | 0,2541 | 1,2524 | 1.001,4183 |
| Series | K-Means | 4 | 0,2757 | 1,1446 | 432,6210 |
| Series | Hierarchical | 4 | 0,2724 | 1,1502 | 358,2251 |

Metrik hanya layak dibandingkan langsung jika dihitung pada subset dan matriks fitur yang sama. Karena jumlah cluster dan dimensi fitur berubah, jangan menyimpulkan satu algoritma unggul secara universal hanya dari satu kolom metrik.

## 4. Interpretasi profil cluster tanpa age_rating

### Movie — K-Means K=2

- Cluster 0: 1.765 judul; rata-rata rating 6,08; median durasi 98 menit. Genre yang sering muncul adalah Comedy, Drama, Horror, Action, dan Thriller.
- Cluster 1: 1.562 judul; rata-rata rating 7,39; median durasi 123 menit. Genre yang sering muncul adalah Drama, Action, Adventure, Crime, dan Comedy.

K-Means menghasilkan dua kelompok dengan ukuran relatif seimbang.

### Movie — Hierarchical K=2

- Ukuran cluster: 577 dan 2.750 judul.
- Kelompok kecil memiliki rata-rata rating dan durasi lebih tinggi daripada kelompok besar.

Pembagian yang sangat tidak seimbang perlu dipertimbangkan dalam interpretasi dan penggunaan hasil. K-Means dan Hierarchical tidak menghasilkan pembagian Movie yang serupa.

### Series — K-Means K=4

| Cluster | Jumlah | Rata-rata rating | Rata-rata durasi | Genre dominan |
|---|---:|---:|---:|---|
| 0 | 347 | 8,01 | 25,64 | Comedy, Animation, Drama |
| 1 | 584 | 7,92 | 52,31 | Drama, Crime, Action, Mystery |
| 2 | 262 | 6,38 | 41,26 | Drama, Comedy, Action |
| 3 | 43 | 7,99 | 97,72 | Drama, Crime, Mystery |

Cluster 3 merupakan kelompok kecil dengan durasi tercatat relatif panjang dan kecenderungan genre Drama–Crime–Mystery. Sebanyak 41 dari 43 judul pada cluster ini memiliki durasi tidak lebih dari 120 menit. Jadi pola tersebut tidak hanya disebabkan dua nilai di atas 120 menit. Namun, label interpretatif tetap harus menggunakan istilah **durasi tercatat panjang**, bukan durasi episode, sampai definisi data dipastikan.

### Series — Hierarchical K=4

Ukuran cluster yang dilaporkan adalah 389, 727, 44, dan 76. Cluster berukuran 44 juga menunjukkan durasi tercatat relatif panjang dan kecenderungan Drama–Crime–Mystery. Profil ini memberi indikasi kesamaan pola dengan salah satu kelompok K-Means, tetapi tidak berarti kedua partisi identik.

Catatan: genre bersifat multi-label. Persentase genre dihitung terhadap jumlah judul dalam cluster; satu judul dapat dihitung pada beberapa genre sehingga total persentase genre dapat melebihi 100%.

## 5. Kesepakatan K-Means dan Hierarchical

ARI antara partisi K-Means dan Hierarchical pada model tanpa `age_rating` yang dipilih:

| Subset | K-Means | Hierarchical | ARI |
|---|---:|---:|---:|
| Movie | K=2 | K=2 | 0,1649 |
| Series | K=4 | K=4 | 0,6619 |

Interpretasi:
- **Movie:** kesepakatan rendah. Kedua algoritma membentuk struktur cluster yang berbeda; ketidakseimbangan ukuran cluster Hierarchical juga perlu diperhatikan.
- **Series:** kesepakatan lebih kuat, walaupun label dan batas cluster tetap tidak sama.

ARI mengukur kesesuaian partisi, bukan kualitas absolut model.

## 6. Pertimbangan penggunaan age_rating

Eksperimen tanpa `age_rating` memperlihatkan peningkatan beberapa metrik internal setelah K dipilih ulang, terutama pada Series. Namun, penghapusan fitur juga mengubah struktur dan interpretasi cluster.

Keputusan yang disarankan untuk tahap laporan:
1. Pertahankan eksperimen empat variabel sebagai model sesuai rancangan awal penelitian.
2. Sajikan model tanpa `age_rating` sebagai eksperimen alternatif/sensitivitas, bukan langsung menggantikan model utama.
3. Gunakan `age_rating` untuk profil deskriptif meskipun fitur tersebut tidak dimasukkan ke matriks clustering alternatif.
4. Jika model akhir akan benar-benar menggunakan tiga variabel, sesuaikan judul, rumusan masalah, tujuan, dan persetujuan dosen agar konsisten dengan metode yang dilaporkan.

Jangan menyebut `age_rating` tidak berguna hanya karena metrik tertentu meningkat setelah fitur dihapus. Ablation mengubah dimensi dan geometri jarak, sehingga hasilnya bukan bukti kausal tentang penting atau tidaknya fitur.

## 7. Rekomendasi sementara

Berdasarkan keluaran yang tersedia, rekomendasi kerja sementara adalah:

- Lanjutkan analisis Movie dan Series secara terpisah karena makna durasi kedua tipe konten berpotensi berbeda.
- Jadikan K-Means kandidat utama untuk interpretasi operasional karena ukuran cluster Movie lebih seimbang; tetap tampilkan Hierarchical sebagai pembanding.
- Untuk Series, tinjau kandidat K=4 pada model tanpa `age_rating` dan bandingkan dengan model empat variabel sebelum menetapkan pilihan.
- Jangan menghapus dua data Series berdurasi di atas 120 menit sebelum definisi dan sumber durasinya diverifikasi.
- Jangan mengganti label produksi, matriks fitur produksi, API, atau aplikasi dengan label eksperimen sebelum keputusan final disetujui.

Rekomendasi ini bersifat sementara. Pemilihan model final perlu mempertimbangkan kesesuaian variabel dengan pertanyaan penelitian, ukuran cluster, profil genre/rating/durasi, kestabilan, serta validasi sumber data.

## 8. Artefak dan tindak lanjut

Audit lokal yang dilaporkan menyatakan 13 dari 13 CSV wajib tersedia dan jumlah label baseline serta dataset sama-sama 4.563 baris.

Namun, pada saat dokumen ini dibuat, file CSV hasil eksperimen belum ditemukan pada branch GitHub `research/methodology-audit`. Karena itu:
- angka dalam dokumen ini merupakan ringkasan dari keluaran lokal yang telah dilaporkan;
- CSV dan grafik tetap perlu ditambahkan ke repository agar hasil dapat direproduksi dan ditinjau;
- lakukan pemeriksaan ulang angka terhadap CSV sebelum dokumen ini dipakai sebagai laporan final;
- catat commit dataset, versi notebook, tanggal eksekusi, parameter, dan versi dependensi.

Lokasi keluaran yang diharapkan:
- `results/methodology/`
- `visualizations/methodology/`

Baseline produksi yang harus tetap tidak berubah:
- `data/processed/feature_matrix.csv`
- `results/kmeans_results.csv`
- `results/hierarchical_labels_k3.json.gz`
- `results/metrics_comparison.csv`


## 9. Pemeriksaan lanjutan: dampak penghapusan age_rating

Tabel berikut diverifikasi dari keluaran analisis lanjutan yang tersedia pada percakapan. Perbandingan dilakukan pada K yang sama untuk konfigurasi empat variabel dan tanpa `age_rating`; ini berbeda dari pemilihan ulang K pada Bagian 3.

| Subset | Algoritma | K | Silhouette 4 variabel | Silhouette tanpa age_rating | ARI antar konfigurasi |
|---|---|---:|---:|---:|---:|
| Movie | Hierarchical | 2 | 0,1716 | 0,2541 | 0,1849 |
| Movie | K-Means | 2 | 0,2030 | 0,2528 | 0,9928 |
| Series | Hierarchical | 6 | 0,2084 | 0,1856 | 0,3443 |
| Series | K-Means | 7 | 0,2187 | 0,2067 | 0,4698 |

Metrik tambahan untuk konfigurasi tanpa `age_rating`:

| Subset | Algoritma | K | Davies–Bouldin | Calinski–Harabasz | Ukuran cluster terkecil–terbesar |
|---|---|---:|---:|---:|---:|
| Movie | Hierarchical | 2 | 1,2524 | 1.001,4183 | 577–2.750 |
| Movie | K-Means | 2 | 1,4025 | 1.471,1748 | 1.562–1.765 |
| Series | Hierarchical | 6 | 1,3518 | 343,4150 | 44–468 |
| Series | K-Means | 7 | 1,4479 | 365,9994 | 43–306 |

Interpretasi yang lebih tepat:
- Pada Movie, penghapusan `age_rating` hampir tidak mengubah partisi K-Means (ARI 0,9928), tetapi mengubah partisi Hierarchical secara besar (ARI 0,1849).
- Pada Series, kedua algoritma menunjukkan perubahan partisi yang cukup besar (ARI 0,3443 dan 0,4698). Selain itu, Silhouette Series justru turun ketika fitur dihapus pada K yang sama.
- Karena itu, bukti tidak mendukung keputusan universal untuk menghapus `age_rating`. Efeknya bergantung pada subset dan algoritma.

## 10. Profil alternatif dan prevalensi genre

Hasil prevalensi genre berdasarkan judul mengonfirmasi beberapa kecenderungan:
- Movie K-Means tanpa `age_rating`: cluster 0 (1.765 judul) paling sering Comedy (39,49%), sedangkan cluster 1 (1.562 judul) paling sering Drama (65,04%).
- Series K-Means tanpa `age_rating`: cluster 0 (347 judul) paling sering Comedy (70,03%); cluster 1 (584 judul) Drama (86,47%); cluster 2 (262 judul) Drama (67,18%); cluster 3 (43 judul) Drama (79,07%), Crime (65,12%), dan Mystery (55,81%).
- Series Hierarchical tanpa `age_rating`: cluster 2 (44 judul) memiliki prevalensi Drama 75,00%, Crime 63,64%, dan Mystery 54,55%.

Persentase dihitung dari jumlah judul yang memiliki genre tertentu dibagi ukuran cluster. Karena genre multi-label, persentase antargenre tidak harus berjumlah 100%.

## 11. Status bukti dan berkas sumber

Keluaran tabel lanjutan tersedia sebagai dua lampiran Markdown pada percakapan, bukan sebagai file CSV mentah di repository. Oleh sebab itu, angka pada Bagian 9–10 merupakan ringkasan terverifikasi dari tabel yang terlihat, tetapi belum menggantikan pemeriksaan file CSV mentah. Sebelum laporan akhir, simpan dan commit CSV sumber beserta grafik eksperimen ke `results/methodology/` dan `visualizations/methodology/`, lalu cocokkan ulang angka tabel.
