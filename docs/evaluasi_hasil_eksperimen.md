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

Pemeriksaan lanjutan terhadap ZIP keluaran eksperimen menemukan 25 berkas CSV/JSON di `results/methodology/` dan 3 grafik PNG di `visualizations/methodology/`. File `final_artifact_audit.csv` mencatat 13 keluaran terpilih dan seluruh 13 entri tersebut berstatus tersedia. Namun, audit itu belum mencakup 12 berkas lain yang juga berada di folder hasil, sehingga daftar audit perlu diperluas sebelum dianggap sebagai inventaris lengkap.

Keluaran ZIP telah diperiksa secara lokal dan cocok dengan ringkasan metrik serta profil dalam dokumen ini. Pada saat pembaruan ini, berkas hasil dari ZIP tersebut belum ditambahkan ke branch GitHub `research/methodology-audit`. Karena itu:
- validasi angka terhadap CSV lokal sudah dilakukan, tetapi bukti sumber belum tersedia bagi reviewer di GitHub;
- CSV/JSON dan grafik perlu ditambahkan ke repository agar hasil dapat direproduksi dan ditinjau;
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

Keluaran tabel lanjutan sebelumnya tersedia sebagai dua lampiran Markdown. Setelah ZIP `methodology-results.zip` diterima, CSV/JSON sumber serta tiga grafik berhasil diperiksa secara lokal. Angka pada Bagian 9–10 telah dicocokkan dengan CSV sumber, sehingga bukan lagi hanya ringkasan dari tabel Markdown. Namun, berkas ZIP belum ditambahkan ke branch GitHub. Sebelum laporan akhir, commit seluruh keluaran yang relevan ke `results/methodology/` dan `visualizations/methodology/`, lalu lakukan pemeriksaan ulang pada salinan yang berada di branch.


## 12. Validasi CSV, grafik, dan kesesuaian sumber kode

Pemeriksaan lokal pada ZIP keluaran menunjukkan:

| Pemeriksaan | Hasil |
|---|---:|
| CSV/JSON di `results/methodology/` | 25 berkas |
| Grafik PNG di `visualizations/methodology/` | 3 berkas |
| Baris `experiment_metrics_k2_k10.csv` | 90 |
| Kombinasi eksperimen–algoritma | 10 |
| Nilai K per kombinasi | K=2 sampai K=10 |
| Baris label pada baseline | 4.563 |
| ID unik baseline | 4.563 |
| Duplikasi kombinasi identitas–eksperimen–algoritma | 0 |
| Ketidaksesuaian metrik, label, dan ukuran profil cluster | 0 |

Nilai pada `model_selection_summary.csv` cocok dengan perhitungan ulang dari `experiment_metrics_k2_k10.csv`. Ukuran cluster pada file label cocok dengan ukuran cluster pada metrik dan profil untuk K terpilih. File label konfigurasi tanpa `age_rating` juga cocok dengan `age_rating_alternative_metrics_k2_k10.csv` dan `cluster_profiles_without_age_rating_best_k.csv`.

### Perbandingan baseline dan empat variabel gabungan

| Eksperimen | Algoritma | K terbaik | Silhouette terbaik | Silhouette K=3 |
|---|---|---:|---:|---:|
| Baseline lima fitur | K-Means | 2 | 0,3481 | 0,2472 |
| Baseline lima fitur | Hierarchical | 2 | 0,3478 | 0,2254 |
| Empat variabel gabungan | K-Means | 2 | 0,2800 | 0,2281 |
| Empat variabel gabungan | Hierarchical | 2 | 0,2689 | 0,1856 |

ARI terhadap label produksi untuk eksperimen empat variabel gabungan adalah 0,9386 pada K-Means dan 0,6025 pada Hierarchical. Hasil ini menunjukkan bahwa penghilangan `content_type` tidak memberikan perubahan yang sama pada kedua algoritma. Model gabungan juga tetap memiliki keterbatasan interpretasi karena skala dan arti durasi Movie dan Series dapat berbeda.

### Catatan visualisasi

- `silhouette_k2_k10.png` dapat dibaca dan tren utamanya sesuai dengan tabel metrik.
- `k3_silhouette_comparison.png` dan `cluster_sizes_k3.png` memiliki label sumbu X yang terlalu panjang; sebagian label saling berdekatan atau melampaui ruang plot. Rapikan rotasi, pemendekan label, ukuran kanvas, dan margin sebelum dipakai dalam laporan.

### Kesesuaian checkpoint notebook dengan ZIP hasil

Checkpoint `06_methodology_experiments-checkpoint.ipynb` yang diunggah kemudian diperiksa langsung. File ini valid sebagai notebook nbformat 4.5 dengan 31 sel. Sel finalisasi dan analisis lanjutan (sel 23–29) memiliki execution count dan keluaran tersimpan; tidak ada output bertipe error pada checkpoint.

Dari 25 berkas CSV/JSON di ZIP:
- **22 berkas dapat ditelusuri ke kode pembangkit pada checkpoint**, termasuk audit kualitas data, sensitivitas durasi Series, label/profil K terbaik, ablation `age_rating`, pemilihan K alternatif, dan konfigurasi fitur.
- **3 berkas belum memiliki kode pembangkit pada checkpoint**:
  - `ari_kmeans_vs_hierarchical_without_age_best_k.csv`
  - `genre_prevalence_by_title_best_k.csv`
  - `final_artifact_audit.csv`

Jadi checkpoint ini adalah sumber lokal yang jauh lebih sesuai dengan ZIP daripada notebook lama yang masih tersimpan di branch, tetapi belum mencakup seluruh proses pembuatan artefak ZIP.

### Perbaikan checkpoint sebelum dimasukkan ke branch

1. **Sel 22 — pemeriksaan keluaran terlalu awal dan ada karakter sisa.** Daftar `expected_outputs` berakhir dengan `,S`, dan output tersimpannya menunjukkan beberapa file belum tersedia. Output itu dibuat sebelum sel finalisasi (sel 23) dijalankan, sehingga statusnya sudah kedaluwarsa. Hapus karakter `S`, pindahkan pemeriksaan ke akhir notebook, dan masukkan daftar file final yang benar.
2. **Sel 27 — kode ablation `age_rating` terduplikasi.** Blok yang sama muncul dua kali dalam satu sel dan menjalankan ulang proses yang sama. CSV akhir tidak memiliki duplikasi baris karena list diinisialisasi ulang, tetapi komputasi menjadi dua kali. Hapus satu salinan blok.
3. **Tiga artefak tambahan** yang tercantum di atas perlu dibuat secara eksplisit dari variabel hasil notebook, atau dikeluarkan dari ZIP jika tidak diperlukan. Jangan menganggapnya dapat direproduksi sebelum kode pembangkitnya ada.
4. **Sel eksekusi lama yang belum dijalankan** perlu diputuskan: sel 3 belum menghasilkan `title_year_review.csv`, dan sel 18 belum menghasilkan label/grafik khusus K=3. Hapus keluaran yang tidak diperlukan dari daftar final atau jalankan dan validasi apabila memang ingin dipertahankan.
5. **Bersihkan output notebook** sebelum commit akhir agar file lebih ringan dan hasil eksekusi tidak tercampur dengan kode yang sudah diperbaiki. Pertahankan file CSV/JSON/PNG sebagai artefak penelitian terpisah.

### Kelengkapan audit dan status

`final_artifact_audit.csv` hanya mencatat 13 dari 25 berkas di `results/methodology/`. Seluruh 13 entri yang dicatat tersedia, tetapi inventaris audit belum mencakup seluruh keluaran.

Validasi lokal atas konsistensi metrik, label, dan profil cluster: **lulus**. Validasi reproduktibilitas terhadap kode di branch: **belum lulus**. PR tetap Draft sampai versi notebook/sumber kode yang tepat diunggah, artefak dihasilkan ulang atau dicocokkan, daftar audit dilengkapi, dan dua grafik K=3 dirapikan.
