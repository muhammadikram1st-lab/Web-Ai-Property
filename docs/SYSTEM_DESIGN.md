# SYSTEM DESIGN & UI/UX SPECIFICATION
## Platform Smart Web Prediksi Valuasi Rumah di Jakarta (AI Property)

Dokumen ini mendefinisikan rancangan antarmuka pengguna, panduan sistem desain, tata letak layar, serta interaksi sistem web AI Property dengan pendekatan visual yang bersih, minimalis, dan profesional.

---

## 1. DESIGN SYSTEM & IDENTITAS VISUAL

### 1.1 Palet Warna (Cyan / Teal Modern Gradient)
Sistem visual mengadopsi gradasi warna berbasis **Teal & Cyan** modern yang memberikan kesan presisi analitik, kecerdasan buatan, dan kepercayaan.

| Elemen Desain | Nilai Hex / Nilai CSS | Penggunaan & Keterangan |
| :--- | :--- | :--- |
| **Primary Brand (Cyan)** | `#06B6D4` (Cyan 500) | Aksen utama, border aktif, link navigasi aktif. |
| **Primary Dark (Teal)** | `#0F766E` (Teal 700) | Header table, state hover tombol, card borders. |
| **Brand Gradient** | `linear-gradient(135deg, #22D3EE, #0F766E)` | Background hero section, tombol aksi utama (CTA). |
| **Dark Neutral (Heading)** | `#0F172A` (Slate 900) | Teks judul utama, label formulir, angka hasil valuasi. |
| **Medium Neutral (Body)** | `#475569` (Slate 600) | Teks paragraf, deskripsi bantuan formulir. |
| **Light Surface (Card)** | `#FFFFFF` (Pure White) | Container form, container hasil, modal dialog. |
| **Background** | `#F8FAFC` (Slate 50) | Warna latar belakang dasar halaman aplikasi. |
| **Borders & Dividers** | `#E2E8F0` (Slate 200) | Garis pemisah komponen dan border input default. |

#### Indikator Status Kewajaran (Muted & Professional Tone)
Agar visual tetap terpadu dan tidak terkesan mencolok:
* **Status Fair (Wajar):** Background `#ECFDF5`, Teks & Border `#059669` (Emerald Muted).
* **Status Overpriced (Kemahalan):** Background `#FEF2F2`, Teks & Border `#B91C1C` (Rose Muted).
* **Status Undervalued (Di Bawah Pasar):** Background `#F0FDFA`, Teks & Border `#0D9488` (Teal Muted).

### 1.2 Tipografi
* **Font Family:** `Inter`, `sans-serif` (Google Fonts).
* **Ukuran & Bobot:**
  * H1 (Headline Utama): 36px, Semi-Bold (600).
  * H2 (Section Title): 24px, Medium (500).
  * Valuation Number: 36px, Bold (700).
  * Body Text: 14px, Regular (400).
  * Microcopy / Helper: 12px, Regular (400).

---

## 2. ARSITEKTUR INFORMASI & SITEMAP (IN-MEMORY SPA)

Sistem beroperasi sebagai **True Single Page Application (SPA)** murni di mana seluruh navigasi antar-modul dikelola via state komponen internal (`activeTab`). URL peramban tetap konstan pada root (`https://system.com/`) tanpa ada push path (`/home`, `/about`, `/faq`).

```text
                                [ https://system.com ]
                                          |
    +-----------------+-------------------+------------------+-----------------+
    |                 |                   |                  |                 |
[ Tab: Home ]   [ Tab: Valuasi ]   [ Tab: Features ]   [ Tab: About Us ]  [ Tab: Help & FAQ ]
    |                 |                   |                  |                 |
 Hero & Ringkas   Form Fisik & Peta   Detail Algoritma    Profil Ikram &     Panduan Penggunaan
 CTA Valuasi      Dashboard Hasil     & Geospasial        Kia (Capstone)     & Tanya-Jawab
```

Navbar selalu menyediakan:
* Logo Brand: **AI Property Jakarta**
* Navigasi Tab: **Home \| Valuasi \| Features \| About Us \| Help & FAQ**
* Language Switcher: **[ ID | EN ]** (Mengubah seluruh teks UI seketika tanpa refresh)

---

## 3. WIREFRAME & RANCANGAN TATA LETAK LAYAR

### 3.1 Layar 1: Landing Page (Tab: Home)

```text
+-----------------------------------------------------------------------------------+
|  AI PROPERTY JAKARTA            Home  Valuasi  Features  About Us  Help/FAQ  [ID|EN] |
+-----------------------------------------------------------------------------------+
|                                                                                   |
|                   PREDIKSI HARGA WAJAR PROPERTI DI JAKARTA                        |
|             Valuasi Cerdas Berbasis Machine Learning dan Analisis Lokasi          |
|                                                                                   |
|                 [ Mulai Valuasi Sekarang ]       [ Pelajari Fitur ]               |
|                                                                                   |
+-----------------------------------------------------------------------------------+
|                                                                                   |
|  RINGKASAN KEUNGGULAN SISTEM                                                      |
|                                                                                   |
|  +------------------------+  +------------------------+  +---------------------+  |
|  | Algoritma XGBoost      |  | Integrasi Geospasial   |  | Evaluasi Penawaran  |  |
|  | Model regresi berbasis |  | Menghitung jarak riil  |  | Membandingkan harga |  |
|  | data pasar properti    |  | stasiun MRT, KRL, tol, |  | tawar terhadap nilai|  |
|  | DKI Jakarta.           |  | sekolah, dan bandara.  |  | pasar wajar.        |  |
|  +------------------------+  +------------------------+  +---------------------+  |
|                                                                                   |
+-----------------------------------------------------------------------------------+
|  (C) 2026 AI Property Jakarta - Capstone Project Ikram & Kia                      |
+-----------------------------------------------------------------------------------+
```

---

### 3.2 Layar 2: Formulir Spesifikasi & Peta Lokasi (Split Screen)

Layar terbagi seimbang secara horizontal: formulir teknis di sisi kiri dan peta interaktif di sisi kanan.

```text
+-----------------------------------------------------------------------------------+
|  AI PROPERTY JAKARTA                                                 [ Kembali ]  |
+-----------------------------------------------------------------------------------+
|  Formulir Valuasi Properti Residensial                                            |
+------------------------------------------+----------------------------------------+
| SPESIFIKASI BANGUNAN                     | TITIK LOKASI (PETA INTERAKTIF)         |
|                                          |                                        |
| Luas Tanah (m2)     Luas Bangunan (m2)   | [ Cari Alamat / Jalan / Wilayah...   ] |
| [ 120           ]   [ 90             ]   +----------------------------------------+
|                                          | |                                    | |
| Kamar Tidur         Kamar Mandi          | |          Leaflet JS Map Box        | |
| [ 3             ]   [ 2              ]   | |                                    | |
|                                          | |                 [X] (Marker Rumah) | |
| Daya Listrik (VA)   Jumlah Lantai        | |             (Stasiun MRT)          | |
| [ 2200          ]   [ 1              ]   | |                                    | |
|                                          | +----------------------------------------+
| Kapasitas Garasi Mobil                   | *Geser marker untuk menentukan lokasi. |
| ( ) 0 - Tidak Ada Garasi                 |                                        |
| (*) 1 - Muat 1 Mobil                     | KECAMATAN TERDETEKSI:                  |
| ( ) 2 - Muat 2 Mobil atau Lebih          | Tebet, Jakarta Selatan                 |
|                                          |                                        |
| Akses Lebar Jalan Depan                  | INDIKATOR JARAK TERHITUNG:             |
| ( ) 0 - Akses Motor / Gang               | - Stasiun KRL Terdekat: 0.8 km         |
| ( ) 1 - Akses Pas 1 Mobil                | - Stasiun MRT Terdekat: 1.2 km         |
| (*) 2 - Akses 2 Mobil (Bisa Papasan)     | - Gerbang Tol Terdekat: 1.9 km         |
|                                          +----------------------------------------+
| Status Sertifikat Hak Milik (SHM)        | HARGA PENAWARAN PENJUAL (OPSIONAL)     |
| ( ) 0 - Non-SHM / Atas Nama Orang Lain   | Masukkan harga penawaran listing:      |
| (*) 1 - SHM Atas Nama Sendiri            | Rp [ 1.750.000.000                   ] |
+------------------------------------------+----------------------------------------+
|                               [ Hitung Estimasi Harga ]                           |
+-----------------------------------------------------------------------------------+
```

---

### 3.3 Layar 3: Dashboard Hasil Valuasi & Ringkasan Spasial

```text
+-----------------------------------------------------------------------------------+
|  AI PROPERTY JAKARTA           [ + Hitung Rumah Baru ]  [ 📄 Unduh Ringkasan PDF ] |
+-----------------------------------------------------------------------------------+
|                                                                                   |
|  HASIL VALUASI HARGA PROPERTI                                                     |
|  Lokasi: Tebet Barat Dalam, Tebet, Jakarta Selatan                                |
|                                                                                   |
|  +-----------------------------------------------------------------------------+  |
|  |  Status Penawaran: [ OVERPRICED (+16.6%) ]                                  |  |
|  |                                                                             |  |
|  |  Estimasi Nilai Pasar Wajar:                                                |  |
|  |  Rp 1.500.000.000                                                          |  |
|  |                                                                             |  |
|  |  Rentang Toleransi Pasar : Rp 1.350.000.000 - Rp 1.650.000.000              |  |
|  |  Harga yang Ditawarkan   : Rp 1.750.000.000                                 |  |
|  |                                                                             |  |
|  |  FAKTOR PENENTU UTAMA (EXPLAINABLE AI / SHAP):                              |  |
|  |  (+) Akses Stasiun KRL & MRT dekat (+ Rp 140 Juta terhadap rata-rata pasar)  |  |
|  |  (+) Luas Bangunan 90 m2 (+ Rp 210 Juta)                                    |  |
|  |  (-) Akses Jalan Sempit Pas 1 Mobil (- Rp 75 Juta)                          |  |
|  |                                                                             |  |
|  |  Catatan Evaluasi:                                                          |  |
|  |  Harga yang ditawarkan berada di atas batas toleransi harga pasar wajar     |  |
|  |  untuk spesifikasi dan aksesibilitas serupa di wilayah ini.                 |  |
|  +-----------------------------------------------------------------------------+  |
|                                                                                   |
|  +----------------------------------------+------------------------------------+  |
|  | AKSESIBILITAS GEOSPASIAL               | PETA LOKASI & FASILITAS SEKITAR    |  |
|  |                                        |                                    |  |
|  | - Stasiun KRL Terdekat     : 0.8 km    | +--------------------------------+ |  |
|  | - Stasiun MRT Terdekat     : 1.2 km    | |                                | |  |
|  | - Halte TransJakarta       : 0.4 km    | |          (MRT)                 | |  |
|  | - Gerbang Tol Terdekat     : 1.9 km    | |             [X] Lokasi Rumah   | |  |
|  | - Rumah Sakit / Faskes     : 0.9 km    | |                                | |  |
|  | - Instansi Pendidikan      : 0.5 km    | |    (Bus)           (Tol)       | |  |
|  | - Sungai / Danau Terdekat  : 0.6 km    | |                                | |  |
|  | - Pusat Perbelanjaan / Mall: 1.1 km    | +--------------------------------+ |  |
|  | - Bandara Terdekat         : 11.5 km   | Leaflet Map with Amenities Layer   |  |
|  +----------------------------------------+------------------------------------+  |
|                                                                                   |
|  Disclaimer:                                                                      |
|  Estimasi ini dihasilkan menggunakan algoritma Machine Learning (XGBoost)         |
|  sebagai bahan referensi (second opinion), bukan dokumen appraisal legal formal.  |
+-----------------------------------------------------------------------------------+
```

### 3.4 Layar 4: Tab Features & About Us

```text
+-----------------------------------------------------------------------------------+
|  AI PROPERTY JAKARTA            Home  Valuasi  Features  About Us  Help/FAQ  [ID|EN] |
+-----------------------------------------------------------------------------------+
|  TENTANG PENGEMBANG & METODOLOGI PROYEK                                           |
|                                                                                   |
|  TIM PENGEMBANG (CAPSTONE PROJECT 2026/2027)                                      |
|  - Muhammad Ikram (41523010113) : Data Engineer & Model AI (XGBoost Regressor)   |
|  - Kia Restu Nugraha (41523010117): Fullstack Web Dev & Model AI (KNN Classifier)  |
|                                                                                   |
|  ARSITEKTUR MODEL DUA TAHAP (DOUBLE-CHECK MECHANISM)                              |
|  1. Model Valuasi (XGBoost): Mengolah 8 fitur fisik dan 8 fitur geospasial mikro  |
|     untuk mengestimasi nilai wajar pasar dalam nominal Rupiah.                    |
|  2. Model Risiko (KNN): Membandingkan deviasi harga tawar terhadap pola cluster   |
|     harga properti sekitar untuk memberikan status wajar atau anomali.            |
+-----------------------------------------------------------------------------------+
```

---

### 3.5 Layar 5: Tab Help & FAQ (Pusat Bantuan & Tanya Jawab)

```text
+-----------------------------------------------------------------------------------+
|  AI PROPERTY JAKARTA            Home  Valuasi  Features  About Us  Help/FAQ  [ID|EN] |
+-----------------------------------------------------------------------------------+
|  PUSAT BANTUAN & PERTANYAAN UMUM (FAQ)                                            |
|                                                                                   |
|  [+] Bagaimana cara AI memprediksi harga wajar rumah?                             |
|      Model XGBoost mempelajari pola dari ribuan data historis pasar properti DKI  |
|      Jakarta, menggabungkan luas tanah, bangunan, dan jarak ke transportasi umum. |
|                                                                                   |
|  [+] Apa arti label status Overpriced, Fair, dan Undervalued?                     |
|      - Fair        : Harga penawaran berada di rentang wajar (+-15% estimasi AI). |
|      - Overpriced  : Harga penawaran > 15% di atas estimasi pasar wajar.          |
|      - Undervalued : Harga penawaran > 15% di bawah estimasi pasar wajar.         |
|                                                                                   |
|  [+] Apakah data dan alamat yang saya masukkan disimpan secara publik?            |
|      Tidak. Seluruh data input hanya digunakan untuk komputasi valuasi dan log    |
|      sistem anonim, tidak dipublikasikan ke publik.                               |
|                                                                                   |
|  [+] Mengapa hanya mencakup wilayah DKI Jakarta?                                  |
|      Model saat ini dikalibrasi khusus untuk pasar residensial 5 kota di DKI      |
|      Jakarta agar tingkat akurasi tetap tinggi dan terkontrol.                    |
+-----------------------------------------------------------------------------------+
```

---

## 4. INTERAKSI & RESPONSE STATE

### 4.1 Validasi Input
* Kolom wajib (luas tanah, luas bangunan, kamar, daya listrik) memiliki validasi batas numerik minimum.
* Jika pin lokasi digeser ke luar perbatasan Provinsi DKI Jakarta, sistem menampilkan panel informasi ringkas berwarna netral:
  * *"Titik lokasi berada di luar jangkauan model. Layanan saat ini terbatas pada wilayah Provinsi DKI Jakarta."*

### 4.2 State Transisi Komputasi
* Tombol aksi menampilkan teks *"Memproses estimasi..."* dengan indikator progress bar bergradasi cyan-teal tanpa animasi yang berlebihan.
* Durasi proses dipertahankan di bawah 2,5 detik.

---

## 5. STANDAR CLEAN CODE & ARSITEKTUR FRONTEND

Agar antarmuka web tetap ringan (*lightweight*) dan memiliki kode sumber yang terstruktur rapi:

1. **State Navigation In-Memory (Zero URL Change):**
   * Menggunakan variabel reactive state (`activeTab = 'home' | 'valuation' | 'features' | 'about' | 'faq'`).
   * Setiap tab dibungkus sebagai komponen mandiri (*modular components*): `<HomeTab />`, `<ValuationTab />`, `<FeaturesTab />`, `<AboutTab />`, `<FaqTab />`.
   * Peramban tetap berada di alamat `https://system.com/` tanpa memicu re-render seluruh halaman (*DOM-diffing only*).
2. **Pustaka Internasionalisasi Ringan (i18n):**
   * Kamus bahasa disusun dalam file JSON lokal (`locales/id.json` dan `locales/en.json`).
   * Pergantian bahasa hanya memperbarui teks di memori tanpa me-*reload* aset atau peta.
3. **Optimasi Beban & Lazy Loading:**
   * Leaflet Map dan GeoJSON data DKI Jakarta hanya di-*import* ketika tab **Valuasi** dibuka (`dynamic import()`).
   * Bundle JavaScript utama dipertahankan di bawah 150 KB untuk menjamin respons kilat bahkan di jaringan seluler lambat.

---

## 6. SPESIFIKASI RESPONSIVITAS (CROSS-DEVICE BREAKPOINTS)

| Kategori Perangkat | Rentang Resolusi | Penyesuaian Tata Letak (Layout Adaptation) |
| :--- | :---: | :--- |
| **Mobile Small / Portrait** | $320\text{px} - 640\text{px}$ | • Single-column vertical layout.<br>• Peta ditempatkan di bawah formulir dengan tinggi tetap $280\text{px}$.<br>• Navbar berganti ke menu drawer / bottom navigation bar. |
| **Tablet / Mobile Landscape**| $641\text{px} - 1024\text{px}$| • 2-column compact grid.<br>• Peta setinggi $400\text{px}$.<br>• Formulir input dibuat 2 kolom per baris. |
| **Laptop & Standard Desktop**| $1025\text{px} - 1440\text{px}$| • Split-screen berdampingan (50% Form Fisik, 50% Peta Leaflet).<br>• Full horizontal navbar dengan language toggle. |
| **Ultrawide & 4K Monitor** | $> 1440\text{px}$ | • Max-width container dipatok $1280\text{px}$ (`max-w-7xl mx-auto`) di tengah layar agar visual tidak renggang. |

---

## 7. SPESIFIKASI TEMPLATE LAPORAN PDF (1 HALAMAN A4)

Dokumen PDF yang dihasilkan saat pengguna menekan tombol *"Unduh Ringkasan PDF"* dirancang sebagai **Laporan Ringkas 1 Halaman (A4 Portrait)** yang formal, terstruktur rapi, dan mudah dicetak.

### 7.1 Layout & Wireframe Dokumen PDF (A4)

```text
+-----------------------------------------------------------------------------------+
|  AI PROPERTY JAKARTA                                  ID DOKUMEN: VAL-20261017-001|
|  Platform Cerdas Prediksi Valuasi Properti Jakarta    Tanggal   : 17 Oktober 2026 |
|  http://system.com                                    Waktu     : 19:30 WIB       |
+===================================================================================+
|                                                                                   |
|                 RINGKASAN ESTIMASI HARGA PASAR WAJAR (SECOND OPINION)             |
|                                                                                   |
|  1. IDENTITAS & LOKASI PROPERTI                                                   |
|  - Alamat / Titik   : Jl. Tebet Barat Dalam No. 12, RT 04/RW 02                   |
|  - Wilayah          : Kecamatan Tebet, Kota Administrasi Jakarta Selatan          |
|  - Titik Koordinat  : Latitude: -6.229728, Longitude: 106.829445                  |
|                                                                                   |
|  2. SPESIFIKASI FISIK BANGUNAN                                                    |
|  +---------------------+---------------------+---------------------------------+  |
|  | Luas Tanah: 120 m2  | Luas Bangunan: 90 m2| Kamar Tidur / Mandi: 3 / 2      |  |
|  | Daya Listrik: 2200VA| Jumlah Lantai: 1    | Kapasitas Garasi   : 1 Mobil   |  |
|  | Lebar Jalan: 2 Mobil| Sertifikat   : SHM  | Status Kepemilikan : Sendiri (1)|  |
|  +---------------------+---------------------+---------------------------------+  |
|                                                                                   |
|  3. HASIL EVALUASI MACHINE LEARNING (DOUBLE-CHECK PIPELINE)                       |
|  +-----------------------------------------------------------------------------+  |
|  | ESTIMASI HARGA WAJAR (XGBOOST) : Rp 1.500.000.000                            |  |
|  | Rentang Toleransi Pasar        : Rp 1.350.000.000  s/d  Rp 1.650.000.000    |  |
|  | Harga Penawaran Penjual        : Rp 1.750.000.000                           |  |
|  | Status Kewajaran (KNN)         : [ OVERPRICED (+16.6%) ]                    |  |
|  +-----------------------------------------------------------------------------+  |
|                                                                                   |
|  4. FAKTOR PENENTU UTAMA (EXPLAINABLE AI / SHAP INSIGHTS)                         |
|  [+] Jarak Stasiun MRT & KRL sangat dekat (+ Rp 140.000.000 dari rata-rata pasar)|
|  [+] Luas bangunan 90 m2 optimal (+ Rp 210.000.000)                               |
|  [-] Akses jalan relatif padat pada jam sibuk (- Rp 75.000.000)                   |
|                                                                                   |
|  5. MATRIKS AKSESIBILITAS GEOSPASIAL MIKRO                                        |
|  +------------------------------+--------+------------------------------+--------+|
|  | Fasilitas Sekitar            | Jarak  | Fasilitas Sekitar            | Jarak  ||
|  +------------------------------+--------+------------------------------+--------+|
|  | Stasiun KRL Terdekat (Tebet) | 0.8 km | Pusat Perbelanjaan (Mall)    | 1.1 km ||
|  | Stasiun MRT Terdekat         | 1.2 km | Sekolah / Kampus Terdekat    | 0.5 km ||
|  | Halte TransJakarta           | 0.4 km | Akses Sungai / Danau         | 0.6 km ||
|  | Gerbang Tol Terdekat         | 1.9 km | Bandara Terdekat (Halim)     | 11.5 km||
|  +------------------------------+--------+------------------------------+--------+|
|                                                                                   |
|  DISCLAIMER LEGALITAS:                                                            |
|  Dokumen ringkasan ini diterbitkan secara otomatis oleh sistem kecerdasan buatan  |
|  sebagai bahan referensi pembanding (second opinion). Dokumen ini bukan merupakan|
|  laporan legal appraisal perbankan atau sertifikat Kantor Jasa Penilai Publik.   |
|                                                                                   |
|                                        [ QR CODE VERIFIKASI KEASLIAN DATA WEB ]   |
+-----------------------------------------------------------------------------------+
```

### 7.2 Fitur Teknis Template PDF
* **Format:** Dokumen standar A4 (210 x 297 mm), margin 15 mm.
* **Header:** Logo sistem di kiri atas, ID Dokumen unik (UUID/Timestamp), dan tanggal cetak.
* **Keamanan Dokumen:** Memuat QR code di pojok kanan bawah yang dapat di-scan untuk membuka kembali catatan log hasil valuasi tersebut secara online di sistem.
* **Teknologi Generator:** Dibuat menggunakan library ringan di backend (Laravel `dompdf` / `barryvdh/laravel-dompdf` atau frontend print generator).


