# Panduan Eksperimen Metodologi MovieAI

## Tujuan

Notebook `notebooks/06_methodology_experiments.ipynb` mengevaluasi apakah hasil clustering lebih sesuai dengan tujuan penelitian yang berfokus pada empat variabel: rating penonton, durasi, genre, dan rating usia.

Notebook dibuat sebagai eksperimen tambahan. Ia tidak menimpa label, matriks fitur, metrik, atau file produksi yang digunakan Streamlit, FastAPI, dan React.

## Skenario

1. **Baseline lima fitur:** mereproduksi skema yang saat ini memakai `content_type`, `audience_rating`, `duration_minutes`, `genres`, dan `age_rating`.
2. **Empat variabel gabungan:** mengeluarkan `content_type` dari matriks. Ini bersifat diagnostik karena definisi durasi film dan serial belum tentu sebanding.
3. **Movie terpisah:** empat variabel diproses dan dimodelkan hanya pada data Movie.
4. **Series terpisah:** empat variabel diproses dan dimodelkan hanya pada data Series.
5. **Sensitivitas durasi Series:** membandingkan hasil ketika Series dengan durasi di atas 120 menit dikeluarkan sementara. Ini bukan aturan cleaning final.
6. **Ablation:** menghapus rating, durasi, genre, dan rating usia satu per satu pada subset Movie serta Series.

K-Means dan Ward Hierarchical diuji pada K=2 sampai K=10. K=3 dipakai sebagai nilai pembanding dengan baseline. Silhouette memakai sampel tetap maksimal 2.000 observasi (random_state=42), sedangkan Davies–Bouldin dan Calinski–Harabasz dihitung pada seluruh subset.

## Cara menjalankan

Dari root repository:

```powershell
python -m pip install -r requirements.txt
python -m pip install scipy
python -m jupyter lab
```

Buka dan jalankan `notebooks/06_methodology_experiments.ipynb` dari atas sampai bawah.

File wajib yang dipakai:
- `data/processed/movies_clean.csv`
- `data/processed/feature_matrix.csv`
- `data/processed/preprocessing_config.json`
- `results/kmeans_results.csv`
- `results/hierarchical_labels_k3.json.gz`

Notebook memerlukan `scikit-learn`, `pandas`, `numpy`, `scipy`, dan `matplotlib`.

## Interpretasi dan batasan

- `content_type` hanya menjadi metadata pada model empat variabel.
- Durasi Series belum dianggap sepenuhnya tervalidasi. Periksa `series_duration_review.csv` dan konfirmasi arti kolom sumber sebelum memilih perlakuan durasi.
- Tahun pada judul hanya diekstrak untuk audit. Notebook tidak membetulkan atau memverifikasi tahun tanpa sumber yang berwenang.
- Metrik internal tidak cukup untuk memilih model final. Gunakan distribusi cluster dan profil empat variabel sebagai pertimbangan.
- Jangan menyalin label eksperimen ke file produksi/API sampai hasilnya ditinjau dan keputusan metodologi dicatat.

## Keluaran

Seluruh tabel eksperimen disimpan pada `results/methodology/`; grafik disimpan pada `visualizations/methodology/`. Nama-nama file baseline/produksi tetap tidak berubah.
