# PRODUCT REQUIREMENTS DOCUMENT (PRD)
## Platform Smart Web untuk Prediksi Valuasi Rumah di Jakarta Menggunakan Algoritma Machine Learning dengan Integrasi Analisis Geospasial (AI Property)

---

## 1. DOKUMEN KONTROL & INFORMASI PROYEK

| Informasi | Detail |
| :--- | :--- |
| **Judul Proyek** | Pengembangan Platform Smart Web untuk Prediksi Valuasi Rumah di Jakarta Menggunakan Algoritma Machine Learning dengan Integrasi Analisis Geospasial |
| **Nama Produk (Working Title)** | **AI Property Jakarta (Proply / Smart Valuer)** |
| **Kategori Sistem** | *Decision Support System* (DSS) berbasis Web & *Machine Learning* |
| **Tim Pengembang & Role** | 1. **Muhammad Ikram (41523010113):** Data Engineer, Spatial Feature Engineer, & AI Developer (Model Regresi XGBoost).<br>2. **Kia Restu Nugraha (41523010117):** Fullstack Web Developer & AI Developer (Model Klasifikasi Risiko KNN). |
| **Target Selesai** | Semester 7 / Sidang Akhir Capstone 2026/2027 |
| **Versi Dokumen** | **v2.0 (Comprehensive Specification)** |

---

## 2. LATAR BELAKANG, VISI & VALUE PROPOSITION

### 2.1 Problem Statement
1. **Asimetri Informasi Pasar:** Pasar properti residensial di DKI Jakarta memiliki disparitas harga yang tinggi antar kawasan. Calon pembeli rumah pertama (khususnya milenial dan Gen Z) sering kali tidak memiliki referensi objektif mengenai harga wajar properti, sehingga rentan menjadi korban manipulasi harga (*markup*) oleh penjual atau agen spekulan.
2. **Keterbatasan Layanan Penilai Konvensional:** Penilaian properti profesional (*appraisal*) umumnya berbiaya mahal, membutuhkan survei lapangan berhari-hari, dan tidak dapat diakses secara instan oleh masyarakat umum.
3. **Kelemahan Model Prediksi Konvensional:** Sebagian besar sistem prediksi yang ada hanya memperhitungkan luas tanah/bangunan atau batas wilayah administratif, tanpa menghitung secara otomatis aksesibilitas riil terhadap simpul transportasi umum (MRT, KRL, TransJakarta) dan gerbang tol yang menjadi faktor penentu utama (*spatial value premium*) harga hunian di Jakarta.

### 2.2 Visi Produk
Menghadirkan platform web penilai harga rumah instan yang transparan, gratis, dan berbasis kecerdasan buatan, yang menggabungkan spesifikasi fisik bangunan dan analisis kedekatan geospasial sebagai **opini pembanding (*second opinion*)** yang objektif bagi masyarakat.

### 2.3 Value Proposition (Keunggulan Utama)
* **Integrasi Geospasial Otomatis:** Pengguna cukup menentukan titik lokasi di peta; sistem secara otomatis menghitung jarak ke stasiun MRT, KRL, halte TransJakarta, gerbang tol, sekolah, danau/sungai, hingga bandara.
* **Mekanisme Double-Check AI:** Menggabungkan prediksi harga wajar dalam nominal Rupiah (**Model XGBoost - Ikram**) dan pendeteksi status kewajaran harga (**Model KNN - Kia**) untuk memberi peringatan apakah properti tersebut *Overpriced, Fair,* atau *Undervalued*.
* **Aksesibilitas Tanpa Hambatan:** Berbasis web responsif, tidak memungut biaya, dan dapat diakses langsung tanpa registrasi yang rumit.

---

## 3. ANALISIS KEBUTUHAN PENGGUNA (USER PERSONA & STORIES)

### 3.1 Profil Pengguna (User Persona)

#### Persona A: "Rian" - Calon Pembeli Rumah Pertama (First-Time Home Buyer)
* **Demografi:** Usia 26 tahun, pekerja kantoran di Sudirman, anggaran Rp 800 Juta – Rp 1,5 Miliar.
* **Pain Points:** 
  * Ragu apakah harga rumah yang diiklankan di marketplace wajar atau kemahalan.
  * Lelah mengukur manual jarak rumah incaran ke stasiun KRL/MRT terdekat.
  * Takut salah investasi dan menanggung beban cicilan KPR yang tidak sebanding dengan nilai aset.
* **Needs:** Web yang bisa langsung memvalidasi harga iklan dan memetakan jarak transportasi umum.

#### Persona B: "Ibu Dewi" - Pemilik Rumah Pribadi (Seller)
* **Demografi:** Usia 45 tahun, berencana menjual rumah warisan keluarga di Jakarta Timur.
* **Pain Points:** 
  * Bingung mematok harga penawaran awal agar cepat laku namun tidak terlalu murah (*undervalued*).
  * Tidak ingin membayar jasa penilai appraisal formal hanya untuk sekadar pasang iklan.
* **Needs:** Estimasi harga wajar pasar (*market price range*) beserta rentang batas atas dan batas bawah.

#### Persona C: "Budi" - Agen Properti Independen
* **Demografi:** Usia 32 tahun, perantara jual-beli properti area Jakarta Selatan & Barat.
* **Pain Points:** Kesulitan meyakinkan calon pembeli yang ragu terhadap harga yang diajukan pemilik rumah.
* **Needs:** Data analitik pembanding berbasis AI yang bisa ditunjukkan sebagai bukti rasionalitas harga.

### 3.2 User Stories
* *Sebagai Rian*, saya ingin memasukkan alamat rumah dan spesifikasinya agar saya mengetahui estimasi harga pasar wajar dalam hitungan detik.
* *Sebagai Rian*, saya ingin melihat status apakah harga yang ditawarkan penjual tergolong *overpriced* agar saya memiliki posisi tawar saat negosiasi.
* *Sebagai Ibu Dewi*, saya ingin mengetahui rentang toleransi harga (batas atas dan bawah) agar saya bisa memasang harga jual yang kompetitif.
* *Sebagai Pengguna*, saya ingin melihat peta interaktif yang menunjukkan fasilitas transportasi di sekitar rumah agar saya tahu seberapa strategis lokasinya.

---

## 4. MODEL PENGEMBANGAN PROYEK (METHODOLOGY)

Proyek ini dikembangkan menggunakan kombinasi metodologi **CRISP-DM (Cross-Industry Standard Process for Data Mining)** untuk siklus hidup Machine Learning, dan **Agile Scrum** untuk siklus rekayasa perangkat lunak web.

```mermaid
flowchart LR
    subgraph ML_Lifecycle ["1. Data & AI Track (CRISP-DM)"]
        D1[Business Understanding] --> D2[Data Scraping & Prep]
        D2 --> D3[Spatial Feature Eng.]
        D3 --> D4[Model Training: XGBoost & KNN]
        D4 --> D5[Model Evaluation & Tuning]
    end

    subgraph Web_Lifecycle ["2. Software Engineering Track (Agile)"]
        W1[UI/UX Mockup Design] --> W2[Frontend Development]
        W2 --> W3[Backend Laravel API]
        W3 --> W4[Integration FastAPI]
        W4 --> W5[User Acceptance Testing]
    end

    D5 -->|Model Export .pkl| W4
```

### Milestone & Roadmap Pengerjaan:
1. **Sprint 1: Fondasi Data & Desain UI** (Penyusunan dataset properti Jakarta, scraping POI fasilitas, pembuatan wireframe UI).
2. **Sprint 2: Rekayasa Fitur Geospasial & Modeling Baseline** (Perhitungan jarak spasial, training awal XGBoost & evaluasi metrik $R^2$/MAPE).
3. **Sprint 3: Modeling Lanjutan & Klasifikasi Risiko** (Hyperparameter tuning XGBoost, pemodelan klasifikasi status kewajaran KNN, pembuatan endpoint FastAPI).
4. **Sprint 4: Frontend-Backend Integration** (Pembangunan form web, peta Leaflet.js, integrasi API AI, penyimpanan histori).
5. **Sprint 5: Evaluasi Sistem & Finalisasi Laporan** (Pengujian akurasi sistem, pengujian antarmuka, penyelesaian buku skripsi Bab 1-5).

---

## 5. ANALISIS KEBUTUHAN SISTEM (SYSTEM REQUIREMENTS)

### 5.1 Functional Requirements (Kebutuhan Fungsional)

| ID | Kode Modul | Deskripsi Kebutuhan Fungsional | Aktor |
| :---: | :--- | :--- | :---: |
| **FR-01** | Landing Page | Sistem menampilkan halaman utama yang memuat profil sistem, statistik fitur, dan tombol aksi (*Call to Action*). | Pengguna |
| **FR-02** | Form Input Fisik | Sistem menyediakan formulir input spesifikasi fisik rumah: Luas Tanah ($m^2$), Luas Bangunan ($m^2$), Kamar Tidur, Kamar Mandi, Daya Listrik (VA), Garasi (jumlah mobil), Status SHM, Lebar Jalan (mobil), dan Jumlah Lantai. | Pengguna |
| **FR-03** | Peta Interaktif | Sistem menyediakan peta Leaflet dengan fitur pencarian alamat (*geocoding*) dan pin lokasi yang dapat digeser (*draggable marker*). | Pengguna |
| **FR-04** | Input Penawaran | Sistem menyediakan kolom opsional untuk memasukkan harga penawaran penjual (IDR) guna analisis kewajaran harga. | Pengguna |
| **FR-05** | Ekstraksi Spasial | Sistem secara otomatis menghitung jarak ke stasiun MRT, KRL, Halte TransJakarta, Gerbang Tol, Sungai/Danau, Bandara, Sekolah, dan Mall. | Sistem |
| **FR-06** | Prediksi Valuasi | Sistem mengeksekusi model XGBoost Regressor (Ikram) untuk menghasilkan estimasi nilai wajar pasar (nominal Rupiah). | Sistem (AI) |
| **FR-07** | Analisis Rentang | Sistem menghitung rentang toleransi harga wajar (Batas Bawah dan Batas Atas estimasi). | Sistem (AI) |
| **FR-08** | Klasifikasi Risiko | Sistem mengeksekusi model KNN (Kia) untuk mengkategorikan penawaran ke dalam kelas: *Overpriced, Fair,* atau *Undervalued*. | Sistem (AI) |
| **FR-09** | Dashboard Hasil | Sistem menyajikan dashboard ringkasan hasil: Angka Estimasi, Badge Status Kewajaran, Rangkuman Jarak Fasilitas, dan Visualisasi Peta. | Pengguna |
| **FR-10** | Logging Histori | Backend Laravel menyimpan histori input dan hasil estimasi ke basis data MySQL untuk kebutuhan audit dan analitik. | Sistem |
| **FR-11** | Navigasi SPA In-Memory | Transisi antar modul (Home, Valuasi, Features, About Us, Help/FAQ) berlangsung tanpa mengubah URL browser (tetap `system.com`). | Pengguna |
| **FR-12** | Dukungan Multibahasa | Sistem menyediakan tombol pengubah bahasa instan antara Bahasa Indonesia (ID) dan Bahasa Inggris (EN) tanpa memuat ulang halaman. | Pengguna |
| **FR-13** | Modul Help & FAQ | Sistem menyajikan panduan penggunaan dan daftar tanya-jawab umum seputar valuasi, sumber data, dan model AI. | Pengguna |
| **FR-14** | Modul About Us | Sistem menyajikan informasi profil pengembang, latar belakang capstone, dan konteks akademik universitas. | Pengguna |
| **FR-15** | Explainable AI (XAI) | Sistem menampilkan 3 faktor penentu utama (*Feature Importance / SHAP*) yang paling memengaruhi kenaikan/penurunan harga properti tersebut. | Pengguna |
| **FR-16** | Ekspor Ringkasan PDF | Pengguna dapat mengunduh dokumen laporan ringkasan valuasi resmi 1 halaman berformat A4 PDF sebagai bukti analisis mandiri (*second opinion*). | Pengguna |

### 5.2 Non-Functional Requirements (Kebutuhan Non-Fungsional)

* **NFR-01 (Performance / Latency):** Waktu respons mulai dari tombol *"Hitung Estimasi"* ditekan hingga hasil tampil tidak melebihi **2,5 detik** dalam kondisi internet normal.
* **NFR-02 (Akurasi Model):** Model XGBoost mencapai batas performa $R^2 > 0.75$ dan $\text{MAPE} < 15\%$ pada data pengujian (*testing set*).
* **NFR-03 (Usability & Responsiveness):** Antarmuka web menerapkan desain responsif (*Mobile-First*) yang nyaman diakses dari layar smartphone berukuran kecil (320px) hingga layar monitor ultrawide (4K).
* **NFR-04 (Reliability & Robustness):** Sistem menangani kasus input tidak valid (misal: luas bangunan lebih besar dari luas tanah) dan memiliki mekanisme *fallback* otomatis: jika API rute geospasial gagal/timeout, sistem beralih seketika menghitung jarak garis lurus (*Haversine Formula*) secara lokal dari database tanpa memicu error 500.
* **NFR-05 (Availability & Cost):** Seluruh komponen geospasial menggunakan teknologi berbasis data terbuka (OpenStreetMap, Nominatim/OSRM, Leaflet) untuk meminimalkan ketergantungan API komersial berbayar.
* **NFR-06 (Clean Code & Modularity):** Kode program frontend dan backend mengikuti prinsip Clean Code, modularitas tinggi, dan pemisahan logika yang bersih sehingga mudah dipelihara (*maintainable*).
* **NFR-07 (Lightweight Footprint):** Aplikasi dioptimasi agar ringan, initial bundle di bawah 150 KB gzipped, dengan teknik *lazy loading* untuk aset peta.

---

## 6. ALUR SISTEM DAN PENGGUNA (FLOWCHARTS)

### 6.1 End-to-End User Flow

```mermaid
flowchart TD
    Start([Mulai]) --> Step1[Pengguna Akses Landing Page]
    Step1 --> Step2[Klik Tombol 'Mulai Cek Valuasi']
    
    Step2 --> Step3[Isi Spesifikasi Fisik Rumah]
    Step3 --> Step4[Cari Alamat / Pin Lokasi di Peta Leaflet]
    Step4 --> Step5[Input Harga Penawaran Penjual - Opsional]
    
    Step5 --> Step6{Validasi Formulir?}
    Step6 -- Tidak Valid --> Step7[Tampilkan Pesan Error Validasi]
    Step7 --> Step3
    
    Step6 -- Valid --> Step8[Kirim Data ke Backend Laravel]
    Step8 --> Step9[Kalkulasi Otomatis Jarak Fasilitas Spasial]
    Step9 --> Step10[Forward Data ke Machine Learning Engine]
    
    Step10 --> Step11[XGBoost Hitung Harga Wajar Rp]
    Step11 --> Step12[KNN Analisis Status Kewajaran]
    Step12 --> Step13[Simpan ke Database MySQL]
    
    Step13 --> Step14[Tampilkan Dashboard Hasil Valuasi & Peta Sekitar]
    Step14 --> End([Selesai])
```

---

## 7. SPESIFIKASI DATA KAMUS INPUT (DATA DICTIONARY)

Sesuai dengan batasan masalah yang tercantum pada dokumen Capstone (`CP IKRAM.docx`), berikut rincian variabel input sistem:

### 7.1 Atribut Fisik Bangunan (Diisi Pengguna di Formulir)
| Nama Variabel | Tipe Data | Satuan / Format | Rentang Nilai Valid | Deskripsi |
| :--- | :---: | :---: | :---: | :--- |
| `luas_tanah` | Float | $m^2$ | $20 - 2000$ | Luas total tanah kavling properti. |
| `luas_bangunan` | Float | $m^2$ | $15 - 2000$ | Luas lantai bangunan fisik. |
| `kamar_tidur` | Integer | Unit | $1 - 15$ | Jumlah kamar tidur yang tersedia. |
| `kamar_mandi` | Integer | Unit | $1 - 10$ | Jumlah kamar mandi. |
| `daya_listrik` | Integer | VA | $900 - 16500$ | Daya sambungan PLN (900, 1300, 2200, 3500, dst). |
| `garasi_mobil` | Integer (Ordinal) | Kode Kategori | `0, 1, 2` | • **0:** Tidak ada garasi (0 mobil)<br>• **1:** Garasi muat 1 mobil<br>• **2:** Garasi luas (muat $\ge 2$ mobil) |
| `shm_status` | Integer (Biner) | Kode Biner | `0, 1` | • **0:** Bukan SHM / Masih atas nama orang lain / HGB / Girik<br>• **1:** SHM valid (Sertifikat Hak Milik atas nama sendiri) |
| `lebar_jalan` | Integer (Ordinal) | Kode Kategori | `0, 1, 2` | • **0:** Akses gang motor / tidak masuk mobil<br>• **1:** Akses pas 1 mobil (harus gantian)<br>• **2:** Akses leluasa (2 mobil atau lebih bisa papasan) |
| `jumlah_lantai` | Integer | Lantai | $1 - 4$ | Jumlah tingkatan lantai bangunan rumah. |
| `harga_penawaran`| BigInt | IDR (Rp) | $\ge 50.000.000$ | Harga penawaran yang diajukan penjual (opsional). |

### 7.2 Atribut Geospasial & Lingkungan (Dihitung Otomatis oleh Sistem)
| Nama Variabel | Tipe Data | Satuan | Sumber Data | Keterangan |
| :--- | :---: | :---: | :--- | :--- |
| `latitude` | Float | Derajat | Pinpoint Peta Leaflet | Garis lintang titik koordinat rumah. |
| `longitude` | Float | Derajat | Pinpoint Peta Leaflet | Garis bujur titik koordinat rumah. |
| `kecamatan` | Categorical | Teks | Geocoding Reverse | 1 dari 44 kecamatan resmi di DKI Jakarta. |
| `dist_mrt` | Float | km | OSRM / Geodesic | Jarak ke stasiun MRT terdekat. |
| `dist_krl` | Float | km | OSRM / Geodesic | Jarak ke stasiun KRL Commuter Line terdekat. |
| `dist_transjakarta`| Float | km | OSRM / Geodesic | Jarak ke halte TransJakarta terdekat. |
| `dist_tol` | Float | km | OSRM / Geodesic | Jarak ke pintu/gerbang tol terdekat. |
| `dist_hidrografi` | Float | km | OpenStreetMap POI | Jarak ke badan air terdekat (sungai/danau). |
| `dist_bandara` | Float | km | Koordinat Bandara | Jarak ke Bandara Halim / Soekarno-Hatta. |
| `dist_pendidikan` | Float | km | OpenStreetMap POI | Jarak ke sekolah / kampus terdekat. |
| `dist_faskes` | Float | km | OpenStreetMap POI / Jakarta Open Data | Jarak ke Rumah Sakit / Puskesmas / Klinik terdekat. |
| `dist_mall_pasar` | Float | km | OpenStreetMap POI | Jarak ke Mall atau Pasar Tradisional besar. |

---

## 8. SPESIFIKASI MOCKUP ANTARMUKA (SCREEN SPECIFICATION)

### Screen 1: Landing Page
* **Hero Section:** Tagline informatif *"Cek Harga Wajar Rumah di Jakarta Bebas Spekulasi"*, dilengkapi tombol *"Mulai Valuasi"*.
* **Fitur Utama Section:** Penjelasan 3 pilar: Algoritma XGBoost, Analisis Geospasial, dan Deteksi Anomali Penawaran.
* **Footer:** Informasi tim pengembang Capstone (Ikram & Kia) dan disclaimer akademis.

### Screen 2: Formulir Spesifikasi & Peta Interaktif
* **Sisi Kiri (Form Input):** Grid input untuk data fisik rumah (luas tanah, kamar, garasi, dll) dengan validasi langsung (*real-time validation*).
* **Sisi Kanan (Interactive Map Box):** 
  * Bar pencarian alamat dengan fitur autocomplete.
  * Peta Leaflet interaktif dengan marker titik rumah.
  * Preview otomatis nama kecamatan yang terdeteksi.

### Screen 3: Dashboard Hasil Valuasi (Result Dashboard)
* **Highlight Card Utama:**
  * Estimasi Harga Wajar Pasar: **Rp 1.450.000.000** (*font tebal warna hijau/netral*).
  * Rentang Harga Wajar: Rp 1.300.000.000 – Rp 1.600.000.000.
* **Risk Indicator Badge:**
  * Label: **`OVERPRICED`** (Merah), **`FAIR`** (Hijau), atau **`UNDERVALUED`** (Biru).
  * Narasi singkat: *"Harga penawaran penjual berada 15% di atas rata-rata harga pasar wajar untuk properti dengan spesifikasi dan lokasi serupa."*
* **Spatial Amenities Breakdown:** Tabel dan kartu jarak ke fasilitas (MRT: 800m, Tol: 1.2km, Sekolah: 400m).
* **Mini Map:** Peta visual yang menggambarkan posisi rumah dikelilingi ikon fasilitas terdekat.

---

## 9. RISIKO PROYEK & STRATEGI MITIGASI

| Risiko / Kendala Potensial | Dampak | Rencana Mitigasi |
| :--- | :---: | :--- |
| **Keterbatasan Kuota / Biaya API Geospasial** | Tinggi | Menggunakan *OpenStreetMap (OSM)* dan engine routing terbuka (OSRM / Nominatim) yang dapat dijalankan tanpa kartu kredit atau biaya langganan. |
| **Kualitas Data Scraping Listing Berisi Outlier** | Tinggi | Menerapkan prosedur pembersihan data ketat menggunakan metode *Interquartile Range* (IQR) untuk membuang harga ekstrem yang tidak masuk akal sebelum training model. |
| **Overfitting pada Model XGBoost** | Sedang | Menerapkan validasi silang (*k-fold cross-validation*) serta regularisasi L1 (`reg_alpha`) dan L2 (`reg_lambda`) pada hyperparameter XGBoost. |
| **Keterlambatan Integrasi Antarmuka Web** | Sedang | Menetapkan kontrak data API (JSON schema) sejak awal sehingga frontend dan backend AI dapat dikembangkan secara paralel tanpa saling menunggu. |
