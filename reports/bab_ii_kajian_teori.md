# BAB II. KAJIAN TEORI
## Clustering Wilayah Pesisir dengan K-Means dan Hierarchical Clustering

> **Catatan penerapan:** teori berikut disusun untuk studi kasus Kelompok 3 pada lembar tugas terbaru, yaitu pengelompokan wilayah pesisir berdasarkan salinitas, suhu, dan kedalaman. Parameter, satuan, jumlah observasi, serta lokasi penelitian harus mengikuti dataset kelompok.

### 2.1 Kecerdasan Buatan (Artificial Intelligence)

Kecerdasan Buatan (*Artificial Intelligence* atau AI) merupakan bidang ilmu komputer yang mempelajari pengembangan sistem yang dapat melakukan tugas yang biasanya membutuhkan kemampuan kognitif manusia, seperti penalaran, pemecahan masalah, pengenalan pola, dan pengambilan keputusan. Salah satu pendekatan yang banyak digunakan dalam AI adalah pembelajaran mesin (*Machine Learning*), yaitu metode yang memungkinkan sistem mempelajari pola dari data.

### 2.2 Machine Learning

Machine Learning merupakan pendekatan yang memungkinkan komputer membangun model berdasarkan data. Dalam pembelajaran terawasi (*Supervised Learning*), data pelatihan memiliki label atau target yang menjadi acuan. Dalam pembelajaran tanpa pengawasan (*Unsupervised Learning*), data tidak memiliki label target yang ditentukan sebelumnya sehingga model berupaya menemukan struktur atau pola dari fitur yang tersedia.

Proyek Kelompok 3 termasuk Unsupervised Learning karena titik pengamatan pesisir dikelompokkan berdasarkan kemiripan nilai salinitas, suhu, dan kedalaman, bukan berdasarkan label kelas yang sudah diketahui.

### 2.3 Clustering

Clustering adalah teknik analisis data untuk membagi objek ke dalam beberapa kelompok berdasarkan kemiripan. Objek di dalam cluster yang sama diharapkan memiliki karakteristik relatif mirip, sedangkan objek pada cluster berbeda diharapkan memiliki perbedaan yang lebih besar menurut fitur dan ukuran jarak yang digunakan.

Hasil clustering dipengaruhi oleh pemilihan variabel, kualitas data, transformasi skala, ukuran jarak, dan parameter algoritma. Nomor cluster yang dihasilkan algoritma hanya merupakan label. Cluster 0 tidak berarti lebih baik atau lebih buruk daripada Cluster 1. Interpretasi harus dilakukan dengan memeriksa nilai aktual dan ringkasan fitur setiap cluster.

### 2.4 Variabel Pengamatan Wilayah Pesisir

Pada studi kasus ini, fitur utama yang digunakan adalah:

1. **Salinitas**: ukuran kadar garam terlarut dalam air. Nilai dan satuan harus mengikuti metode serta sumber pengukuran yang digunakan kelompok.
2. **Suhu**: ukuran kondisi termal air pada titik dan waktu pengamatan. Dalam dataset lapangan umumnya dicatat dalam derajat Celsius (°C), tetapi satuan sumber tetap harus diperiksa.
3. **Kedalaman**: jarak vertikal permukaan air terhadap dasar perairan pada lokasi pengamatan. Satuan umum adalah meter (m), sesuai metadata alat atau sumber data.

Setiap baris dataset harus merepresentasikan satu unit observasi yang konsisten, misalnya satu stasiun pada satu waktu pengukuran. Apabila satu stasiun diukur pada waktu berbeda, kelompok harus memutuskan apakah setiap pengukuran dipertahankan sebagai observasi terpisah atau diringkas; keputusan tersebut dapat mengubah pola cluster dan harus dijelaskan.

### 2.5 Preprocessing Data

Preprocessing merupakan tahap menyiapkan data sebelum dimasukkan ke algoritma. Tahap yang relevan untuk proyek ini meliputi:

- **Pemeriksaan struktur:** memastikan satu baris mewakili unit pengamatan yang jelas dan setiap kolom memiliki tipe data yang benar.
- **Pemeriksaan nilai kosong:** menghitung nilai kosong per variabel dan menetapkan cara penanganan. Penghapusan atau imputasi tidak boleh dilakukan tanpa mencatat jumlah data dan alasannya.
- **Pemeriksaan duplikasi:** membedakan pengulangan baris yang benar-benar duplikat dari pengukuran berulang yang memang dilakukan di lokasi atau waktu berbeda.
- **Pemeriksaan rentang dan pencilan:** menelusuri nilai ekstrem atau tidak mungkin berdasarkan satuan, metode pengukuran, dan metadata sumber. Pencilan tidak otomatis dihapus karena dapat merepresentasikan kondisi lingkungan yang nyata.
- **Konsistensi satuan:** menyeragamkan satuan pengukuran sebelum perhitungan jarak.

#### 2.5.1 Standardisasi

Salinitas, suhu, dan kedalaman dapat memiliki rentang angka yang berbeda. Pada algoritma berbasis jarak, variabel dengan rentang lebih besar dapat memberikan kontribusi lebih dominan. Salah satu pilihan adalah standardisasi skor-z:

\[
z = \frac{x - \mu}{\sigma}
\]

dengan \(x\) sebagai nilai pengamatan, \(\mu\) sebagai rata-rata fitur, dan \(\sigma\) sebagai simpangan baku fitur. Setelah transformasi, setiap fitur memiliki rata-rata mendekati nol dan simpangan baku mendekati satu (dengan asumsi simpangan baku tidak nol).

Standardisasi harus dipasang (*fit*) pada data pelatihan atau dataset analisis yang ditetapkan, kemudian transformasi yang sama digunakan untuk seluruh algoritma yang dibandingkan. Simpan parameter scaler agar hasil dapat direproduksi.

### 2.6 Ukuran Jarak

Ukuran jarak digunakan untuk menyatakan tingkat perbedaan antarobservasi atau antarkelompok. Jarak Euclidean antara dua observasi dengan tiga fitur dapat ditulis sebagai:

\[
d(\mathbf{x},\mathbf{y}) =
\sqrt{(x_1-y_1)^2+(x_2-y_2)^2+(x_3-y_3)^2}
\]

Dalam proyek ini, tiga dimensi tersebut dapat merepresentasikan salinitas, suhu, dan kedalaman setelah preprocessing. Pemakaian Euclidean perlu disertai penjelasan tentang satuan dan skala data; karena itu, standardisasi umumnya perlu dipertimbangkan sebelum jarak dihitung.

### 2.7 Algoritma K-Means

K-Means merupakan algoritma clustering partisional yang membagi observasi menjadi sejumlah \(K\) cluster. Algoritma berusaha meminimalkan jumlah kuadrat jarak observasi terhadap centroid cluster masing-masing. Fungsi objektif umumnya ditulis:

\[
J = \sum_{k=1}^{K}\sum_{\mathbf{x}_i\in C_k}
\|\mathbf{x}_i-\boldsymbol{\mu}_k\|^2
\]

dengan \(C_k\) sebagai cluster ke-k dan \(\boldsymbol{\mu}_k\) sebagai centroid cluster tersebut (MacQueen, 1967).

#### 2.7.1 Tahapan K-Means

1. Menentukan jumlah cluster \(K\).
2. Menginisialisasi \(K\) centroid.
3. Menghitung jarak setiap observasi ke seluruh centroid.
4. Menetapkan observasi ke centroid terdekat.
5. Menghitung ulang centroid sebagai rata-rata anggota cluster.
6. Mengulangi penetapan anggota dan pembaruan centroid hingga perubahan cluster/centroid memenuhi kondisi berhenti atau batas iterasi tercapai.

#### 2.7.2 Kelebihan dan Keterbatasan

K-Means relatif mudah diterapkan dan efisien pada data numerik berukuran cukup besar. Namun, jumlah cluster harus ditentukan terlebih dahulu, hasil dapat dipengaruhi inisialisasi centroid, dan algoritma sensitif terhadap skala fitur serta pencilan. K-Means juga menggunakan pusat berbasis rata-rata sehingga kurang sesuai untuk kelompok yang sangat tidak beraturan atau berbeda kepadatan. Oleh sebab itu, beberapa inisialisasi dan nilai \(K\) perlu diuji dengan prosedur yang terdokumentasi.

### 2.8 Hierarchical Clustering

Hierarchical Clustering membentuk struktur cluster bertingkat. Salah satu pendekatan yang umum adalah *agglomerative*, yaitu dimulai dengan menganggap setiap observasi sebagai satu cluster tersendiri. Pada setiap langkah, dua cluster yang paling dekat menurut ukuran jarak dan aturan *linkage* digabungkan. Proses tersebut berulang hingga seluruh observasi membentuk satu hierarki atau sampai jumlah cluster tertentu dipilih.

Ward (1963) memperkenalkan pendekatan penggabungan hierarkis berdasarkan fungsi objektif. Dalam praktik, jenis linkage yang digunakan perlu dicantumkan karena dapat mengubah hasil penggabungan.

#### 2.8.1 Jenis Linkage

- **Single linkage:** menggunakan jarak minimum antara anggota dua cluster.
- **Complete linkage:** menggunakan jarak maksimum antara anggota dua cluster.
- **Average linkage:** menggunakan rata-rata jarak pasangan anggota dari dua cluster.
- **Ward linkage:** memilih penggabungan yang menghasilkan kenaikan sekecil mungkin pada variasi dalam cluster; implementasi standar Ward menggunakan kriteria berbasis Euclidean.

#### 2.8.2 Dendrogram

Dendrogram merupakan diagram pohon yang menampilkan urutan dan jarak penggabungan cluster. Pemotongan dendrogram pada ketinggian tertentu menghasilkan sejumlah cluster. Pemilihan titik potong tidak hanya berdasarkan tampilan gambar, tetapi perlu dipertimbangkan bersama metrik evaluasi dan kemudahan interpretasi profil kelompok.

#### 2.8.3 Kelebihan dan Keterbatasan

Hierarchical Clustering memungkinkan peneliti melihat struktur pengelompokan pada beberapa tingkat melalui dendrogram dan tidak mengharuskan jumlah cluster ditentukan sebelum struktur dibangun. Keterbatasannya, kebutuhan waktu dan memori dapat meningkat pada jumlah observasi besar. Pada prosedur agglomerative standar, penggabungan yang sudah dilakukan umumnya tidak dapat dibatalkan. Hasil juga sensitif terhadap pilihan jarak, linkage, dan skala fitur.

### 2.9 Evaluasi Hasil Clustering

Jika label cluster sebenarnya tidak tersedia, kualitas pengelompokan dapat diperiksa menggunakan metrik internal. Metrik ini mengukur karakteristik geometris cluster pada ruang fitur dan tidak membuktikan bahwa kelompok tersebut merupakan kategori alamiah yang pasti.

1. **Silhouette Score.** Mengukur seberapa dekat suatu observasi dengan anggota cluster sendiri dibandingkan dengan cluster tetangga terdekat. Nilainya berkisar dari -1 sampai 1; nilai lebih tinggi umumnya menunjukkan pemisahan yang lebih baik (Rousseeuw, 1987).
2. **Davies-Bouldin Index (DBI).** Mengukur kemiripan rata-rata suatu cluster terhadap cluster lain berdasarkan sebaran dalam cluster dan jarak antarkelompok. Nilai lebih rendah umumnya menunjukkan cluster lebih kompak dan lebih terpisah (Davies & Bouldin, 1979).
3. **Calinski-Harabasz Index (CHI).** Membandingkan dispersi antarcluster dengan dispersi di dalam cluster. Nilai lebih tinggi umumnya menunjukkan pemisahan relatif yang lebih kuat.

Metrik tersebut memiliki asumsi dan preferensi bentuk cluster yang berbeda. Karena itu, hasil metrik sebaiknya dibaca bersama jumlah anggota cluster, ringkasan nilai salinitas/suhu/kedalaman, dan visualisasi. Untuk perbandingan yang adil, gunakan observasi dan matriks fitur yang sama pada kedua algoritma.

### 2.10 Kerangka Perbandingan K-Means dan Hierarchical Clustering

Perbandingan dalam proyek ini sebaiknya mengikuti alur berikut:

1. Tetapkan dataset dan unit observasi yang sama.
2. Bersihkan dan validasi kolom salinitas, suhu, serta kedalaman.
3. Lakukan standardisasi dengan parameter yang sama untuk dua metode.
4. Tentukan kandidat jumlah cluster K-Means melalui prosedur yang dijelaskan.
5. Jalankan Agglomerative Hierarchical dengan ukuran jarak dan linkage yang dinyatakan; tentukan cara pemotongan dendrogram.
6. Hitung metrik internal pada observasi dan representasi fitur yang sebanding.
7. Bandingkan distribusi anggota, profil tiap cluster, dan keterbacaan hasil.
8. Simpan kode, parameter, versi library, serta hasil agar eksperimen dapat diulang.

## Daftar Pustaka Bab II

- Davies, D. L., & Bouldin, D. W. (1979). A cluster separation measure. *IEEE Transactions on Pattern Analysis and Machine Intelligence, PAMI-1*(2), 224–227. https://doi.org/10.1109/TPAMI.1979.4766909
- MacQueen, J. (1967). Some methods for classification and analysis of multivariate observations. In *Proceedings of the Fifth Berkeley Symposium on Mathematical Statistics and Probability* (Vol. 1, pp. 281–297). University of California Press.
- Rousseeuw, P. J. (1987). Silhouettes: A graphical aid to the interpretation and validation of cluster analysis. *Journal of Computational and Applied Mathematics, 20*, 53–65. https://doi.org/10.1016/0377-0427(87)90125-7
- Ward, J. H., Jr. (1963). Hierarchical grouping to optimize an objective function. *Journal of the American Statistical Association, 58*(301), 236–244. https://doi.org/10.1080/01621459.1963.10500845
- scikit-learn developers. (n.d.). *Clustering performance evaluation*. https://scikit-learn.org/stable/modules/clustering.html#clustering-performance-evaluation
