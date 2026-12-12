# Dokumentasi Logic System & Algoritma — Platform ValuasiProperti DKI Jakarta (`WebProperty`)

> **Tujuan Dokumen:** Inventarisasi seluruh algoritma, rumus matematis, mekanisme pencarian, dan *business logic* yang berjalan secara aktual di dalam kode `WebProperty` (Frontend React + Backend Laravel + AI Service FastAPI) sebagai bahan **Laporan Kelompok Capstone** dan **Persiapan Tanya-Jawab Sidang Penguji**.

---

## Ringkasan Cepat (Peta Fitur → Algoritma / Logic)

| No | Fitur Aplikasi | Algoritma / Mekanisme Utama | Lokasi Kode Aktual |
| :-: | :--- | :--- | :--- |
| 1 | **Pencarian Alamat & Autocomplete Peta** | Regex Normalization + Hybrid 3-Tier Search (Local Substring → Photon OSM Fuzzy/Prefix → Nominatim Fallback) + Bounding-Box Filter DKI | `frontend/src/components/MapPicker.jsx` |
| 2 | **Pencarian Rumah Pembanding Terdekat** | SQL Bounding-Box Pre-Filter (`±0,12°`) + Haversine Distance + Weighted Multi-Criteria Similarity Scoring + `usort` Ranking | `backend/app/Http/Controllers/Api/PropertyListingController.php` |
| 3 | **Ekstraksi Jarak 12 Fasilitas & 36 Radius** | Vectorized Haversine (NumPy) + Multi-Radius Counting (1/3/5 km) + Top-5 Partial Sort (`argpartition`) + OSRM Table API (Contraction Hierarchies) + Fallback `1,25×` | `ai-service/app/pipelines/poi_network.py` |
| 4 | **Referensi Harga Tetangga (Spatial KNN-10)** | `BallTree` (`metric="haversine"`) pada 6.089 rumah latih + Lookup Median Kecamatan | `ai-service/app/pipelines/poi_network.py` |
| 5 | **Prediksi Harga Wajar Rumah** | Pipeline `OneHotEncoder` + **XGBoost Regressor** (`reg:absoluteerror`, `hist`, **Monotonic Constraints 56 fitur**, 5-Fold GridSearchCV, Target `log1p(harga/m²)`) | `ai-service/app/models/model_runner.py` & `train_xgboost.py` |
| 6 | **Penjelasan Faktor Penentu Harga (XAI)** | **TreeSHAP** (`shap.TreeExplainer`) + Additive Grouping + Konversi Log-SHAP ke Rupiah | `ai-service/app/models/model_runner.py` |
| 7 | **Evaluasi Kewajaran Harga Penjual** | **K-Nearest Neighbors (KNN) Classifier** + Threshold Deviasi Persentase (`±15%` / `±18%`) | `ai-service/app/models/model_runner.py` |
| 8 | **Analitik Data Pasar per Wilayah** | SQL Filtering + Outlier Trimming + Statistik Deskriptif (Median, Mean, Centroid) + Ranking Kecamatan | `backend/app/Http/Controllers/Api/PropertyListingController.php` |
| 9 | **Visualisasi Rumah 3D Interaktif** | Procedural 3D Mesh Generation (Three.js/WebGL) + 3D Raycasting + Bidirectional State Sync | `frontend/src/components/InteractiveHouse3D.jsx` |
| 10 | **Navigasi 1-Layar Beranda & Tema Global** | Discrete Scene State Machine (Wheel/Touch/Key Debounce Lock `950ms`) + Global CSS Theme Sync | `frontend/src/components/HomeTab.jsx` & `App.jsx` |
| 11 | **Orkestrasi API & Ketahanan Sistem** | Decoupled 3-Tier RESTful API + HTTP Timeout (`15s`) + Graceful Hedonic Fallback + Logging SQLite (`UUID`) | `backend/app/Http/Controllers/Api/ValuationController.php` & `AIServiceClient.php` |

---

## Rincian Logic System & Algoritma per Fitur

### 1. Fitur Pencarian Alamat & Autocomplete Peta
- **File:** `frontend/src/components/MapPicker.jsx` (`normalizeAddressQuery`, `isLikelyInJakarta`, `fetchLocationSuggestions`)
- **Alur Logic:**
  1. **Normalisasi Teks (Regex):** Menghapus spasi berlebih dan memperluas singkatan umum Indonesia (`jl.` / `jln.` → `Jalan`, `gg.` → `Gang`).
  2. **Pencarian 3-Lapis (*Hybrid Search*):**
     - **Lapis 1 (Lokal):** Pencocokan *substring* (`includes`) ke daftar fasilitas/stasiun DKI Jakarta yang sudah dimuat dari backend.
     - **Lapis 2 (Utama — Photon API / Komoot OSM):** Menggunakan mesin pencarian berbasis Elasticsearch OpenStreetMap yang mendukung ***prefix matching* dan *typo/fuzzy matching*** (misal salah ketik *"chairul"* tetap menemukan *"Chairil"*), dibatasi *bounding box* Jabodetabek (`106.55,-6.48,107.12,-6.06`) dengan prioritas kedekatan ke pusat Jakarta (`-6.2088, 106.8456`).
     - **Lapis 3 (Cadangan — Nominatim OSM):** Dipanggil otomatis apabila Photon tidak mengembalikan hasil atau gagal terhubung.
  3. **Validasi Wilayah DKI Jakarta:** Menyaring hasil menggunakan regex penolakan wilayah penyangga (`tangerang|bekasi|depok|bogor|banten|jawa barat`) serta batas koordinat DKI (`lat: -6.38 s/d -6.09`, `lon: 106.68 s/d 106.98`), lalu menghilangkan duplikasi teks alamat (*deduplication* dengan `Set`).
  4. **Interaksi Pin Peta:** Mendukung klik/geser (*drag*) pin Leaflet.js dan *reverse geocoding* untuk mendeteksi kecamatan otomatis.

> **Jika ditanya penguji:** *"Pencarian alamatnya pakai algoritma apa?"*  
> **Jawab:** Menggunakan *hybrid search* 3 lapis: normalisasi regex lokal, pencarian *prefix & fuzzy matching* berbasis **Photon OSM API** dengan batasan *bounding box* Jakarta, serta *fallback* ke **Nominatim API** jika tidak ditemukan.

---

### 2. Fitur Pencarian Properti Pembanding Terdekat (*Comparable Listings*)
- **File:** `backend/app/Http/Controllers/Api/PropertyListingController.php` (`findComparableListings`)
- **Alur Logic & Rumus:**
  1. **Spatial Bounding-Box Pre-Filter (SQL):** Mengambil kandidat rumah dari tabel `property_listings` dalam kotak `latitude ± 0,12°` dan `longitude ± 0,12°` (~13 km) agar tidak perlu menghitung jarak ke seluruh database.
  2. **Perhitungan Jarak Haversine:** Menghitung jarak geografis $d_{\text{km}}$ antara rumah input dan tiap kandidat pada permukaan bola bumi ($R = 6.371\text{ km}$).
  3. **Weighted Multi-Criteria Similarity Scoring:** Menggabungkan kedekatan jarak dan kemiripan ukuran fisik (luas tanah $LT$ & luas bangunan $LB$):
     $$\text{Score} = (0{,}65 \times d_{\text{km}}) + 1{,}8 \times \left(\frac{|LT_i - LT_{\text{user}}|}{\max(LT_{\text{user}}, 30)} + \frac{|LB_i - LB_{\text{user}}|}{\max(LB_{\text{user}}, 30)}\right)$$
  4. **Pengurutan (*Ranking*):** Mengurutkan kandidat secara menaik (`usort`, skor terkecil = paling mirip & paling dekat) lalu mengambil **Top-6** properti pembanding, lengkap dengan konversi `similarity_score` (`55%–100%`).

> **Jika ditanya penguji:** *"Bagaimana sistem memilih 6 rumah pembanding?"*  
> **Jawab:** Menggunakan *bounding-box filter* SQL, lalu dihitung jarak **Haversine** dan diberi skor kemiripan berbobot (*weighted similarity*) yang memadukan jarak lokasi (`bobot 0,65`) dan selisih rasio luas tanah serta luas bangunan (`bobot 1,8`), kemudian diurutkan dari skor terkecil.

---

### 3. Fitur Ekstraksi Geospasial Real-Time (12 Jarak OSRM & 36 Kepadatan Radius)
- **File:** `ai-service/app/pipelines/poi_network.py` (`RealPOINetworkEngine`)
- **Alur Logic:**
  1. **Vectorized Haversine (NumPy):** Saat permintaan masuk, sistem menghitung jarak garis lurus secara vektor terhadap seluruh **11.267 titik POI riil** (`data_poi_jakarta.csv`) dalam 12 kategori.
  2. **Multi-Radius Density Counting:** Menghitung jumlah titik dengan jarak $\le 1\text{ km}$, $\le 3\text{ km}$, dan $\le 5\text{ km}$ per kategori → menghasilkan **36 fitur kepadatan**.
  3. **Top-5 Candidate Selection (`np.argpartition`):** Mengambil 5 titik terdekat per kategori secara cepat ($O(n)$ tanpa *full sort*) → total maksimal 60 titik tujuan.
  4. **OSRM Driving Table API:** Mengirim **1 permintaan HTTP tunggal** ke `router.project-osrm.org/table/v1/driving/` (berbasis graf jaringan jalan OpenStreetMap & algoritma *Contraction Hierarchies*) untuk memperoleh jarak tempuh jalan terpendek per kategori.
  5. **Fallback Otomatis:** Jika server OSRM *timeout* (> 6 detik) atau *offline*, sistem otomatis memakai aproksimasi `jarak Haversine × 1,25` agar layanan tetap berjalan.

---

### 4. Fitur Referensi Pasaran Mikro — Spatial KNN-10 & Median Kecamatan
- **File:** `ai-service/app/pipelines/poi_network.py` (`SpatialMarketReferenceEngine`)
- **Alur Logic:**
  1. **BallTree Spatial Indexing (`sklearn.neighbors.BallTree`):** 6.089 koordinat rumah latih (`spatial_knn_reference.csv`) diindeks dalam struktur pohon ruang **BallTree** dengan metrik `haversine` (pencarian tetangga terdekat dalam kompleksitas $O(\log n)$).
  2. **Spatial KNN-10:** Mencari 10 rumah latih terdekat dari koordinat input, lalu menghitung `knn10_mean_harga_m2`, `knn10_median_harga_m2`, dan jarak rata-ratanya (`knn10_avg_dist_km`).
  3. **District Median Lookup:** Mengambil median harga/m² kecamatan dari kamus empiris `model_metadata.json` (dengan *fallback* ke `global_median_m2` DKI Jakarta apabila kecamatan belum tercatat).

---

### 5. Fitur Prediksi Harga Wajar Rumah (XGBoost + Monotonic Constraints)
- **File:** `ai-service/app/models/model_runner.py` & `projectvaluasi/ml-service/train_xgboost.py`
- **Alur Logic:**
  1. **Rekayasa Fitur (68 Fitur):** Menggabungkan 2 fitur kategorikal (`kota`, `kecamatan` via `OneHotEncoder`), fitur fisik & turunannya (`log1p(LT)`, `log1p(LB)`, rasio `LB/LT`, `total_ruangan`), 48 fitur geospasial, dan 3 referensi spasial.
  2. **XGBoost Regressor (Percobaan ke-6):**
     - Fungsi objektif: **L1 Absolute Error (`reg:absoluteerror`)** agar tahan terhadap outlier harga rumah mewah.
     - Metode pohon: Histogram-based (`tree_method="hist"`), dioptimasi dengan **5-Fold `GridSearchCV`**.
     - **Monotonic Constraints (56 Fitur Terkendala):** Mengunci arah percabangan pohon (`-1` untuk jarak 10 fasilitas positif & jumlah risiko banjir/sungai; `+1` untuk jumlah 10 fasilitas positif, jarak banjir/sungai, serta 8 fitur fisik/spasial).
     - Target prediksi: $\hat{y}_{\log} = \ln(1 + \text{harga/m}^2)$, lalu dikembalikan ke Rupiah total:
       $$\hat{Y}_{\text{IDR}} = \left(e^{\hat{y}_{\log}} - 1\right) \times \text{Luas Tanah}$$
  3. **Rentang Harga Wajar:** Dihitung sebesar **`±15%`** dari estimasi wajar (selaras dengan Median Error model `~15%`).

---

### 6. Fitur Explainable AI — Faktor Penentu Harga (TreeSHAP)
- **File:** `ai-service/app/models/model_runner.py` (`_compute_treeshap_factors`)
- **Alur Logic:**
  1. **TreeSHAP (`shap.TreeExplainer`):** Menghitung nilai kontribusi Shapley $\phi_i$ secara eksak untuk setiap fitur pada seluruh pohon keputusan XGBoost.
  2. **Additive Feature Grouping:** Memanfaatkan sifat aditif Shapley Values untuk menjumlahkan kontribusi fitur-fitur terkait ke dalam kelompok yang mudah dibaca pengguna (misal: `Luas Tanah & Bangunan`, `Lokasi & Pasaran Lingkungan Sekitar`, `Akses Stasiun MRT`, dll.).
  3. **Konversi Log-SHAP ke Rupiah:** Mengubah dampak skala logaritma menjadi estimasi pengaruh Rupiah ($\Delta\text{Rp} = \hat{Y}_{\text{IDR}} \times (1 - e^{-\phi_{\text{grup}}})$), menyaring dampak `< Rp 5 Juta`, lalu mengurutkan **6 faktor terbesar**.

---

### 7. Fitur Deteksi Kewajaran Harga Penjual (*Risk Classification*)
- **File:** `ai-service/app/models/model_runner.py` (`evaluate_risk`)
- **Alur Logic:**
  1. Menghitung selisih persentase penawaran penjual terhadap estimasi wajar:
     $$\text{Deviasi (\%)} = \frac{\text{Harga Penawaran} - \text{Estimasi Wajar}}{\text{Estimasi Wajar}} \times 100\%$$
  2. Menggunakan **K-Nearest Neighbors (KNN) Classifier** (`knn_classifier.pkl`) dengan 9 fitur masukan (fisik, referensi spasial, harga tawar/m², harga wajar/m², deviasi %, dan skor kedekatan transit) untuk memprediksi kelas `Undervalued` / `Fair` / `Overpriced` beserta probabilitas kepercayaan (*confidence*), dikombinasikan dengan *guardrail* batas kewajaran (`±12%` s/d `±18%`).

---

### 8. Fitur Analitik Data Pasar per Wilayah
- **File:** `backend/app/Http/Controllers/Api/PropertyListingController.php` (`marketAnalytics`)
- **Alur Logic:**
  - Filter SQL (`LIKE`) berdasarkan kota dan kecamatan.
  - **Outlier Trimming:** Mengabaikan listing dengan harga/m² di luar rentang wajar (`< Rp 4,5 Jt/m²` atau `> Rp 125 Jt/m²`) saat menghitung statistik.
  - Menghitung **Median harga/m²**, **Median harga rumah**, **Centroid wilayah** (rata-rata lat/lon), rata-rata fisik (LT, LB, lantai, % SHM, % jalan 2 mobil), dan mengurutkan daftar kecamatan berdasarkan jumlah sampel terbanyak.

---

### 9. Fitur Visualisasi Rumah 3D Interaktif & UI
- **File:** `frontend/src/components/InteractiveHouse3D.jsx` & `HomeTab.jsx`
- **Alur Logic:**
  - **Procedural 3D Geometry (Three.js/WebGL):** Membangun objek rumah, atap, jendela, mobil, jalan, dan panel surya secara dinamis berdasarkan state spesifikasi (`LT, LB, lantai, garasi, jalan, listrik, SHM`) di atas kanvas transparan (`alpha: true`) yang menyatu dengan tema Siang/Malam.
  - **3D Raycasting:** Saat user mengklik bagian rumah 3D di Kalkulator Valuasi, `THREE.Raycaster` mendeteksi mesh yang diklik (`userData.partKey`) dan langsung memperbarui angka pada formulir (*bidirectional sync*).
  - **Discrete Viewport Scene Machine (`HomeTab.jsx`):** Mengunci scroll halaman Beranda (`overflow: hidden`) dan menangkap event `wheel`, `touch`, serta `keydown` dengan *debounce lock* `950 ms` untuk menggerakkan transisi antar-adegan 1 layar penuh (Hero → Interlude → 4 Fitur Horizontal → Penutup).

---

### 10. Orkestrasi Backend Laravel & Ketahanan Sistem (*Fault Tolerance*)
- **File:** `backend/app/Http/Controllers/Api/ValuationController.php` & `backend/app/Services/AIServiceClient.php`
- **Alur Logic:**
  1. **Validasi Masukan Ketat:** Memvalidasi seluruh rentang angka fisik (`LT 15–5000`, `LB 10–5000`, koordinat dalam batas DKI Jakarta) sebelum meneruskan ke AI Service.
  2. **Komunikasi HTTP Timeout (`15 detik`) + Graceful Fallback:** Jika AI Service sedang *offline* atau gagal merespons, `AIServiceClient` otomatis beralih ke kalkulasi hedonik cadangan agar aplikasi web tidak *crash*.
  3. **Persistensi Riwayat (`valuation_logs`):** Setiap transaksi valuasi diberi `UUID` dan disimpan ke SQLite/MySQL (termasuk jarak OSRM riil dari AI Service dan faktor TreeSHAP berformat JSON) sehingga mendukung fitur histori dan cetak PDF (`FactSheetPDF.jsx`).
