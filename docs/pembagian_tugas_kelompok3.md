# Pembagian Tugas — Kelompok 3

Dokumen tugas AI 2026/2027 mencantumkan anggota Kelompok 3: Fakhrul Aqasya, Bintang, Afif Fajriyananto, Alfania Alika Safitri, dan Fikri Restu Nugraha. Tabel berikut adalah pembagian kerja yang diusulkan berdasarkan koordinasi internal sebelumnya, disesuaikan dengan topik resmi pada dokumen terbaru: Unsupervised Learning—Clustering wilayah pesisir berdasarkan salinitas, suhu, dan kedalaman.

| Anggota | Tanggung jawab yang diusulkan | Output |
|---|---|---|
| Fikri Restu Nugraha | Ketua, koordinasi, Bab I, Bab II, review jurnal, integrasi dan pemeriksaan laporan | Draf Bab I–II, matriks review, catatan progres, laporan terintegrasi |
| Bintang | Pencarian/pengumpulan dataset pesisir, validasi sumber dan satuan, data dictionary, cleaning, EDA | Dataset mentah/bersih, data dictionary, log cleaning, ringkasan EDA |
| Fakhrul Aqasya | Preprocessing fitur, standardisasi, matriks fitur, implementasi K-Means | Notebook preprocessing dan K-Means, uji kandidat K, label cluster, centroid dan evaluasi |
| Afif Fajriyananto | Agglomerative Hierarchical Clustering, pilihan linkage, dendrogram, evaluasi dan perbandingan | Notebook hierarchical, dendrogram, label cluster, metrik dan tabel komparasi |
| Alfania Alika Safitri | Visualisasi hasil, dashboard/demo, dokumentasi, video presentasi | Grafik akhir, dashboard/demo, storyboard dan video 3–5 menit |

## Aturan serah-terima

1. Bintang menetapkan sumber data, unit observasi, periode pengukuran, satuan, dan versi dataset final.
2. Fakhrul dan Afif menggunakan dataset dan matriks fitur yang sama. Parameter yang berbeda harus dicatat sebagai bagian perbandingan algoritma.
3. Fikri memeriksa kesesuaian review jurnal, sitasi, metodologi, dan konsistensi angka pada laporan.
4. Alfania menggunakan hasil eksperimen yang sudah diperiksa; angka cluster tidak boleh dibuat sebagai ilustrasi seolah-olah hasil nyata.
5. Semua anggota meninjau dan menyetujui hasil akhir serta berpartisipasi dalam demonstrasi.

## Branch yang disarankan

- Fikri: `docs/project-literature`
- Bintang: `feat/dataset-eda` (buat branch baru dari main apabila branch sudah digabung atau tidak aktif)
- Fakhrul: `feat/preprocessing-kmeans`
- Afif: `feat/hierarchical-comparison`
- Alfania: `feat/dashboard-demo`

Sebelum membuat branch, tarik `main` terbaru dan pastikan tidak ada pekerjaan lokal yang belum disimpan. Ajukan perubahan lewat Pull Request dan jangan melakukan force-push tanpa koordinasi.
