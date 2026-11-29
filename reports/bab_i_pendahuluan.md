# BAB I. PENDAHULUAN
## Pengelompokan Wilayah Pesisir Berdasarkan Salinitas, Suhu, dan Kedalaman

> **Status draf:** lokasi wilayah pesisir, periode pengukuran, sumber dataset, satuan, dan jumlah titik pengamatan belum diberikan. Bagian bertanda **[isi sesuai data kelompok]** wajib dilengkapi sebelum laporan dikumpulkan. Tidak ada angka hasil pengukuran atau hasil clustering yang diasumsikan dalam draf ini.

### 1.1 Latar Belakang

Wilayah pesisir merupakan kawasan peralihan antara daratan dan lautan yang memiliki karakteristik lingkungan yang dapat berbeda antar lokasi maupun waktu pengamatan. Kondisi perairan pesisir dapat digambarkan melalui sejumlah parameter fisik dan kimia. Dalam proyek ini, parameter yang menjadi fokus adalah salinitas, suhu, dan kedalaman perairan. Ketiga variabel tersebut memberikan deskripsi numerik mengenai kondisi perairan pada titik pengamatan yang dianalisis.

Apabila pengamatan dilakukan pada banyak titik, pemeriksaan setiap titik secara terpisah dapat menyulitkan peneliti untuk melihat kemiripan karakteristik antarwilayah. Salah satu pendekatan yang dapat digunakan untuk mengeksplorasi pola tersebut adalah *Unsupervised Learning*, khususnya teknik *clustering*. Clustering mengelompokkan objek berdasarkan kemiripan atribut tanpa memerlukan label kelompok yang telah ditentukan sebelumnya. Dalam konteks proyek ini, objek yang dikelompokkan adalah titik atau lokasi pengamatan pesisir, sedangkan atributnya berupa nilai salinitas, suhu, dan kedalaman.

Proyek Kelompok 3 menerapkan dua algoritma, yaitu K-Means dan Hierarchical Clustering. K-Means membentuk sejumlah kelompok berdasarkan kedekatan observasi terhadap pusat cluster. Hierarchical Clustering membangun struktur pengelompokan bertingkat melalui proses penggabungan atau pemisahan cluster. Penggunaan dua pendekatan tersebut memungkinkan hasil partisi dibandingkan dengan struktur hierarkis yang dapat ditampilkan melalui dendrogram.

Sebelum proses clustering, kualitas data perlu diperiksa, termasuk kelengkapan pengukuran, konsistensi satuan, nilai yang tidak wajar, dan kemungkinan pencatatan berulang. Salinitas, suhu, dan kedalaman memiliki skala serta satuan yang berbeda. Oleh karena itu, standardisasi atau transformasi skala perlu dipertimbangkan agar perbedaan rentang angka tidak menyebabkan satu variabel mendominasi perhitungan jarak. Proses preprocessing dan pemilihan ukuran jarak harus dijelaskan agar hasil pengelompokan dapat ditinjau dan diulang.

Berdasarkan hal tersebut, proyek ini bertujuan mengeksplorasi kemiripan kondisi perairan pada **[nama wilayah pesisir/lokasi penelitian]** berdasarkan data salinitas, suhu, dan kedalaman yang dikumpulkan pada **[periode pengamatan]**. Hasil clustering diharapkan memberikan gambaran kelompok titik pengamatan dengan karakteristik parameter yang relatif serupa. Kelompok yang terbentuk merupakan hasil analisis terhadap variabel yang digunakan, bukan penetapan otomatis bahwa suatu wilayah lebih baik, lebih buruk, atau lebih sehat daripada wilayah lainnya.

### 1.2 Rumusan Masalah

1. Bagaimana memeriksa dan menyiapkan data pengamatan wilayah pesisir yang memuat parameter salinitas, suhu, dan kedalaman?
2. Bagaimana menerapkan algoritma K-Means untuk mengelompokkan titik pengamatan berdasarkan ketiga parameter tersebut?
3. Bagaimana menerapkan Hierarchical Clustering dan menggambarkan proses penggabungan kelompok melalui dendrogram?
4. Bagaimana membandingkan hasil K-Means dan Hierarchical Clustering dengan menggunakan data, fitur, dan dasar evaluasi yang sebanding?
5. Bagaimana karakteristik setiap cluster jika ditinjau dari nilai salinitas, suhu, dan kedalaman?

### 1.3 Tujuan Proyek

1. Mengidentifikasi struktur dan kualitas dataset pengamatan wilayah pesisir.
2. Melakukan preprocessing terhadap data salinitas, suhu, dan kedalaman agar siap digunakan dalam pengukuran jarak.
3. Menerapkan K-Means untuk membentuk kelompok titik pengamatan.
4. Menerapkan Hierarchical Clustering serta menyajikan dendrogram.
5. Membandingkan hasil kedua algoritma menggunakan prosedur dan metrik evaluasi yang terdokumentasi.
6. Menginterpretasikan profil cluster berdasarkan parameter lingkungan yang dianalisis.

### 1.4 Manfaat Proyek

**Manfaat akademis:** menjadi sarana penerapan konsep Unsupervised Learning dan dua algoritma clustering pada data lingkungan.

**Manfaat analitis:** membantu merangkum kemiripan karakteristik titik pengamatan pesisir berdasarkan tiga parameter yang dipilih.

**Manfaat dokumentasi:** menghasilkan alur preprocessing, pemodelan, evaluasi, dan visualisasi yang dapat diperiksa serta diulang.

Hasil proyek merupakan eksplorasi data dan tidak menggantikan pengukuran lapangan, kajian oseanografi, ataupun penilaian kualitas lingkungan yang memerlukan parameter dan standar tambahan.

### 1.5 Batasan Masalah

1. Objek analisis adalah titik atau lokasi pengamatan di **[nama wilayah pesisir]**.
2. Variabel yang digunakan adalah salinitas, suhu, dan kedalaman sesuai kolom dan satuan pada dataset kelompok.
3. Data bersumber dari **[hasil pengukuran lapangan / instansi / repositori data: jelaskan dan cantumkan tautan atau dokumen]** dengan periode **[tanggal/periode]**.
4. Kolom identitas lokasi, koordinat, tanggal, atau kode stasiun digunakan untuk pelacakan dan interpretasi, bukan otomatis menjadi fitur clustering. Variabel tersebut hanya dimasukkan sebagai fitur apabila ada alasan metodologis yang dijelaskan.
5. K-Means dan Hierarchical Clustering menggunakan baris observasi dan matriks fitur hasil preprocessing yang sama. Jika sampling dilakukan karena kendala komputasi, sampel yang sama digunakan untuk kedua metode.
6. Penanganan data kosong, pencilan, perbedaan satuan, dan standardisasi harus dicatat secara eksplisit.
7. Hasil cluster menunjukkan kemiripan berdasarkan tiga parameter yang digunakan. Hasil tersebut tidak secara otomatis membuktikan hubungan sebab-akibat atau status mutu perairan.
8. Jumlah cluster, profil akhir, dan kesimpulan baru ditetapkan setelah eksperimen dan evaluasi dilakukan.

### 1.6 Sistematika Penulisan

Laporan terdiri atas delapan bagian sesuai pedoman tugas. Bab I menjelaskan pendahuluan dan batasan proyek. Bab II membahas konsep AI, Machine Learning, Unsupervised Learning, clustering, K-Means, Hierarchical Clustering, preprocessing, dan evaluasi. Bab III menyajikan review jurnal ilmiah yang relevan. Bab IV menjelaskan dataset, tahapan simulasi, hasil eksperimen, tabel, dan grafik. Bab V membahas serta menginterpretasikan hasil. Bab VI berisi kesimpulan dan saran. Bab VII memuat dokumentasi kegiatan atau tautan video. Bab VIII menjelaskan pembagian tugas dan status kontribusi anggota.

---

## Informasi yang wajib dilengkapi kelompok

| Informasi | Isian |
|---|---|
| Nama wilayah pesisir | **[belum ditentukan]** |
| Sumber data dan pemilik data | **[belum ditentukan]** |
| Periode pengamatan | **[belum ditentukan]** |
| Jumlah titik/stasiun pengamatan | **[belum diketahui]** |
| Satuan salinitas | **[ikuti sumber data; tulis eksplisit]** |
| Satuan suhu | **[°C atau sesuai sumber data]** |
| Satuan kedalaman | **[m atau sesuai sumber data]** |
| Jumlah data kosong/pencilan | **[hasil pemeriksaan dataset]** |
