# MovieAI — Pencarian Film dan Serial

Aplikasi Streamlit untuk mencari judul pada katalog penelitian MovieAI, mengambil poster melalui The Movie Database (TMDB), lalu menampilkan metadata dataset dan label K-Means.

## Alur aplikasi

1. Pengguna mengetik judul film atau serial.
2. Aplikasi mencari kandidat pada \`data/processed/movies_clean.csv\`.
3. Pengguna memilih judul katalog yang paling sesuai.
4. Aplikasi mencari poster di TMDB sesuai jenis konten (Movie atau Series).
5. Jika hasil TMDB ambigu, pengguna diminta mengonfirmasi judul/tahun yang benar.
6. Aplikasi menampilkan metadata MovieAI dan label K-Means berdasarkan \`source_id\`.

## Sumber data

| Informasi | Sumber |
|---|---|
| Judul dan identitas katalog | Dataset MovieAI |
| Jenis konten, rating, durasi, genre, klasifikasi usia | Dataset MovieAI |
| Label K-Means | \`results/kmeans_results.csv\` |
| Poster | TMDB API |

Poster TMDB merupakan lapisan visual dan **tidak** menjadi fitur preprocessing atau input K-Means/Hierarchical Clustering.

## Prasyarat data

Pastikan file berikut tersedia:

- \`data/processed/movies_clean.csv\`
- \`results/kmeans_results.csv\`

File label K-Means harus memiliki kolom \`source_id\` dan \`cluster_kmeans\`.

## Menyiapkan TMDB API Read Access Token

Aplikasi memerlukan token untuk mengambil poster dari TMDB.

1. Buat atau masuk ke akun di [The Movie Database](https://www.themoviedb.org/).
2. Buka [API Settings](https://www.themoviedb.org/settings/api).
3. Ajukan/lihat **API Read Access Token** pada bagian API.
4. Salin token tersebut. Jangan kirim token ke chat, jangan tulis langsung ke source code, dan jangan commit token ke GitHub.
5. Dari root repositori di PowerShell, buat file secrets lokal:

\`\`\`powershell
New-Item -ItemType Directory -Force .streamlit | Out-Null
Copy-Item .streamlit/secrets.toml.example .streamlit/secrets.toml
notepad .streamlit/secrets.toml
\`\`\`

6. Isi file \`.streamlit/secrets.toml\` dengan:

\`\`\`toml
TMDB_BEARER_TOKEN = "TEMPEL_API_READ_ACCESS_TOKEN_DI_SINI"
\`\`\`

7. Simpan file. File \`.streamlit/secrets.toml\` sudah dimasukkan ke \`.gitignore\` dan tidak boleh diunggah.

Sebagai alternatif, set environment variable \`TMDB_BEARER_TOKEN\` sebelum menjalankan aplikasi.

## Instalasi dan menjalankan aplikasi

Disarankan menggunakan Python 3.11 atau lebih baru.

\`\`\`powershell
python -m pip install -r app/requirements.txt
python -m streamlit run app/streamlit_app.py
\`\`\`

Kemudian buka URL lokal yang ditampilkan Streamlit, biasanya \`http://localhost:8501\`.

## Menjalankan tanpa token

Halaman katalog dan metadata MovieAI tetap dapat digunakan tanpa token TMDB. Poster hanya akan aktif setelah token dikonfigurasi.

## Kredit dan atribusi TMDB

Logo TMDB ditampilkan pada bagian **Tentang & kredit sumber poster**. Aplikasi juga menampilkan pemberitahuan berikut:

> This product uses the TMDB API but is not endorsed or certified by TMDB.

Lihat [dokumentasi resmi TMDB](https://developer.themoviedb.org/docs/faq) untuk persyaratan atribusi dan [panduan gambar TMDB](https://developer.themoviedb.org/docs/image-basics).

## Catatan pengembangan

- Pencarian katalog dilakukan pada dataset lokal, bukan mengganti data penelitian dengan data TMDB.
- Jika hasil TMDB ambigu, aplikasi meminta konfirmasi agar poster tidak salah dipasangkan.
- Poster dan metadata TMDB tidak dimasukkan ke matriks fitur clustering.
- OCR/pengenalan poster dan penyimpanan poster permanen tidak menjadi bagian dari prototipe ini.


## Halaman analisis clustering

Saat dijalankan, Streamlit akan menampilkan halaman tambahan dari folder `app/pages/`:

- **Dashboard** — ringkasan katalog dan distribusi cluster awal.
- **K-Means** — pengaturan K, metrik evaluasi, proyeksi PCA, dan profil cluster.
- **Hierarchical Clustering** — Agglomerative Clustering dengan Ward linkage, dendrogram, metrik, dan profil cluster.
- **Perbandingan Algoritma** — membandingkan kedua algoritma pada jumlah cluster dan feature matrix yang sama.
- **Rekomendasi** — mengambil judul dalam cluster yang sama dan mengurutkannya berdasarkan cosine similarity pada feature matrix.

Halaman clustering memerlukan `data/processed/feature_matrix.csv` selain dataset katalog. Matriks fitur harus memiliki kolom `source_id` serta seluruh fitur numerik yang dihasilkan notebook preprocessing. Aplikasi akan memvalidasi bahwa ID matriks sama dengan ID katalog dan menyelaraskan urutannya sebelum menjalankan model.

Dendrogram ditampilkan dari sampel tetap agar tetap terbaca; label Hierarchical Clustering dihitung pada seluruh observasi. Silhouette Score dihitung menggunakan sampel tetap maksimal 2.000 observasi, sedangkan Davies-Bouldin dan Calinski-Harabasz menggunakan seluruh observasi.

Skor rekomendasi merupakan cosine similarity yang dipetakan ke skala 0–100 untuk tampilan. Nilai tersebut bukan probabilitas dan bukan penilaian kualitas film.
