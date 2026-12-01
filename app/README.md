# MovieAI Poster App (Prototype)

Aplikasi Streamlit untuk mengunggah poster, mencocokkan judul secara manual ke katalog MovieAI, lalu menampilkan informasi film/serial dari dataset. Jika artefak label K-Means tersedia, aplikasi juga menampilkan cluster untuk judul terpilih.

## Status fitur

- [x] Unggah poster JPG/JPEG/PNG (maksimum 10 MB)
- [x] Pratinjau poster selama sesi
- [x] Pencarian judul lokal dengan pencocokan exact, substring, dan fuzzy
- [x] Menampilkan metadata dari movies_clean.csv
- [x] Membaca label K-Means secara opsional dari results/kmeans_results.csv
- [ ] Membaca judul poster secara otomatis dengan OCR/vision
- [ ] Menyimpan poster secara permanen ke penyimpanan objek/database
- [ ] Menampilkan hasil Hierarchical Clustering setelah artefaknya tersedia

**Penting:** prototipe ini belum melakukan OCR atau pengenalan gambar otomatis. Pengguna harus mengetik/konfirmasi judul agar poster tidak salah dipasangkan dengan film lain. Poster yang diunggah tidak disimpan ke repositori dan tidak mengubah dataset atau matriks fitur clustering.

## Prasyarat data

Jalankan notebook notebooks/01_data_understanding.ipynb sehingga file berikut tersedia:

data/processed/movies_clean.csv

Agar label K-Means muncul, file berikut juga harus tersedia:

results/kmeans_results.csv

File hasil K-Means harus memiliki kolom source_id dan cluster_kmeans.

## Menjalankan aplikasi

Jalankan dari direktori utama repositori:

```bash
python -m pip install -r app/requirements.txt
streamlit run app/streamlit_app.py
```

## Prinsip integrasi dengan penelitian

Poster, URL gambar, dan identitas API hanya berfungsi sebagai data pendukung tampilan/pencarian. Ketiganya tidak dimasukkan ke matriks fitur K-Means atau Hierarchical Clustering. Fitur clustering tetap mengikuti kontrak dataset dan konfigurasi preprocessing yang telah disepakati tim.
