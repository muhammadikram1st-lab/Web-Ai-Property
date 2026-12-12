# DOKUMEN ARSITEKTUR SISTEM & MACHINE LEARNING PIPELINE
## Platform Smart Web Prediksi Valuasi Rumah di Jakarta (AI Property)

Dokumen ini menjelaskan arsitektur perangkat lunak, struktur repositori terpisah, konsep basis data, serta integrasi pemodelan *Machine Learning* antara **Model Valuasi Harga (Muhammad Ikram)** dan **Model Deteksi Risiko (Kia Restu Nugraha)**.

---

## 1. STRUKTUR FOLDER PROYEK (DECOUPLED MONOREPO / MULTI-DIR)

Sesuai kebutuhan skalabilitas dan pemisahan tugas, repositori proyek dibagi menjadi **3 folder independen**:

```text
ai-property-jakarta/
├── frontend/             # Folder Terpisah: Aplikasi Antarmuka Pengguna
│   ├── public/           # Aset statis (icon, logo, gambar)
│   ├── src/
│   │   ├── components/   # Komponen UI (Formulir, Leaflet Map, Result Card, Badges)
│   │   ├── pages/        # Halaman: Landing Page, Form Input, Dashboard Hasil
│   │   ├── services/     # API Client (Axios/Fetch ke Backend Laravel)
│   │   └── App.jsx / vue # Single Page Application (React / Vue / Vite)
│   ├── package.json
│   └── vite.config.js
│
├── backend/              # Folder Terpisah: REST API Server (Laravel 11)
│   ├── app/
│   │   ├── Http/Controllers/Api/  # Controller Valuasi, Fasilitas, & Histori
│   │   ├── Models/                 # Eloquent Model (ValuationLog, Amenity, District)
│   │   └── Services/               # Service Layer: Forwarder ke AI & Mapbox/OSRM
│   ├── routes/
│   │   └── api.php                 # Rute REST API publik & internal
│   ├── database/
│   │   └── migrations/             # Struktur Tabel MySQL
│   ├── .env
│   └── composer.json
│
├── ai-service/           # Folder Terpisah: Machine Learning Engine (Python FastAPI)
│   ├── app/
│   │   ├── main.py                 # FastAPI Application Gateway
│   │   ├── api/routes.py           # Endpoint: /api/v1/property/evaluate
│   │   ├── core/config.py          # Setting lingkungan
│   │   ├── models/                 # File Bobot Model (.pkl / .joblib)
│   │   │   ├── xgboost_regressor.pkl   # Model 1 (Muhammad Ikram)
│   │   │   └── knn_classifier.pkl      # Model 2 (Kia Restu Nugraha)
│   │   └── pipelines/
│   │       ├── preprocessor.py     # Scaling, Encoding, & Spatial Normalization
│   │       └── feature_extractor.py
│   ├── requirements.txt
│   └── run.py                      # Uvicorn runner
│
└── docs/                 # Dokumentasi PRD, Arsitektur, & Panduan Setup
    ├── PRD.md
    └── ARSITEKTUR_SISTEM.md
```

---

## 2. DIAGRAM ARSITEKTUR KOMPONEN SISTEM

Arsitektur sistem dibangun dengan konsep **Layered Decoupled Architecture** yang memisahkan tanggung jawab antarmuka, server aplikasi web, dan mesin kecerdasan buatan.

```mermaid
flowchart TD
    %% Layer 1: Client
    subgraph L1 ["1. Client Layer (Frontend App)"]
        UI["SPA Frontend (React / Vue / Tailwind + Leaflet JS)"]
    end

    %% Layer 2: Web Server
    subgraph L2 ["2. Application Layer (Backend Laravel 11)"]
        Controller["Laravel API Controller"]
        DB[(Database MySQL<br/>Cache POI & Log Pengguna)]
        Controller --- DB
    end

    %% Layer 3: Services
    subgraph L3 ["3. External & AI Service Layer"]
        GIS["External GIS API<br/>(Nominatim Geocoding & OSRM)"]
        FastAPI["AI Service Gateway (Python FastAPI)"]
    end

    %% Layer 4: ML Pipeline
    subgraph L4 ["4. Machine Learning Engine (Inference)"]
        Preproc["Spatial Feature Preprocessing"]
        Model1["Model 1 (Ikram): XGBoost Regressor<br/>(Estimasi Harga Wajar Nominal Rp)"]
        Model2["Model 2 (Kia): KNN Risk Classifier<br/>(Status: Overpriced / Fair / Undervalued)"]
    end

    %% Clean Top-to-Bottom Connections
    UI -->|1. HTTP REST Call Form Data| Controller
    Controller -->|2. Query Geocoding & Jarak| GIS
    Controller -->|3. Forward Data Fisik + Jarak| FastAPI
    FastAPI --> Preproc
    Preproc --> Model1
    Model1 --> Model2
```

---

## 3. KONSEP BASIS DATA (DATABASE ARCHITECTURE)

### 3.1 Mengapa Sistem Ini Tetap Membutuhkan Database?
Meskipun model *Machine Learning* melakukan kalkulasi secara *real-time in-memory*, sistem web tetap membutuhkan basis data relasional (**MySQL**) untuk 3 tujuan krusial:
1. **Cache Fasilitas Geospasial (Performance & Cost Saving):** Menyimpan daftar titik koordinat stasiun MRT/KRL, pintu tol, dan fasilitas penting di DKI Jakarta agar sistem tidak perlu memanggil API pihak ketiga terus-menerus setiap detik.
2. **Histori Valuasi (Audit & Logging):** Menyimpan data rumah yang pernah dicek oleh pengguna beserta estimasi harga yang dikeluarkan sistem. Data ini berguna untuk analisis analitik di masa depan.
3. **Master Data Wilayah:** Menyimpan daftar kecamatan dan kelurahan resmi di DKI Jakarta untuk validasi input formulir di frontend.

### 3.2 Desain Skema Basis Data (Entity Relationship)

```mermaid
erDiagram
    DISTRICTS ||--o{ AMENITIES : has
    DISTRICTS ||--o{ VALUATION_LOGS : contains

    DISTRICTS {
        int id PK
        string name "Nama Kecamatan (misal: Tebet)"
        string city "Kota Administrasi (misal: Jakarta Selatan)"
    }

    AMENITIES {
        int id PK
        int district_id FK
        string name "Nama Fasilitas (misal: Stasiun MRT Blok M)"
        string category "transport / toll / school / hospital"
        decimal latitude
        decimal longitude
    }

    VALUATION_LOGS {
        uuid id PK
        int district_id FK
        decimal user_latitude
        decimal user_longitude
        int land_area "Luas Tanah"
        int building_area "Luas Bangunan"
        int bedrooms
        int bathrooms
        bigint offered_price "Harga Tawar Penjual"
        bigint predicted_price "Hasil Prediksi XGBoost (Ikram)"
        string risk_status "Fair / Overpriced / Undervalued (Kia)"
        decimal price_deviation_pct "Selisih Persentase"
        timestamp created_at
    }
```

### 3.3 SOP Sinkronisasi Database Tim (Ikram & Kia)
Untuk menjaga agar skema basis data antara komputer Ikram dan Kia selalu sinkron 100%:
1. **File Sumber Kebenaran (Single Source of Truth):**
   * File skema SQL resmi disimpan di root repositori: [`database_setup.sql`](file:///c:/Users/zzzzz/Documents/DATA%20KULIAH/CP/database_setup.sql).
2. **Aturan Perubahan Struktur:**
   * Setiap kali ada penambahan tabel, kolom baru, atau data seed, **wajib diperbarui langsung di file `database_setup.sql`** (bukan hanya diedit manual di phpMyAdmin lokal).
3. **Cara Pakai oleh Kia (Fullstack Dev):**
   * Kia cukup membuka **phpMyAdmin** lokalnya $\rightarrow$ klik tab **Import** $\rightarrow$ pilih file `database_setup.sql` $\rightarrow$ klik **Go**.
   * Database `ai_property_jakarta` beserta seluruh tabel relasi dan master data kecamatan DKI Jakarta langsung otomatis terpasang dalam hitungan detik.


---

## 4. SEQUENCE DIAGRAM (ALUR KERJA DAN INTERAKSI DATA)

```mermaid
sequenceDiagram
    autonumber
    actor User as Pengguna (Browser)
    participant Front as Frontend (React / Vue)
    participant Back as Backend (Laravel 11)
    participant GIS as External GIS / Map API
    participant AI as AI Engine (FastAPI)

    User->>Front: 1. Input spesifikasi rumah & pin lokasi di peta
    Front->>Back: 2. POST /api/valuations (Payload spesifikasi & koordinat)
    Back->>GIS: 3. Hitung jarak ke stasiun MRT, KRL, dan Tol terdekat
    GIS-->>Back: 4. Kembalikan data jarak rute (km)
    Back->>AI: 5. POST /api/v1/property/evaluate (Fisik + Jarak + Harga Tawar)
    
    activate AI
    Note over AI: Model Ikram (XGBoost) memprediksi Harga Wajar (Rp)
    Note over AI: Model Kia (KNN) menentukan Status Kewajaran Harga
    AI-->>Back: 6. Kembalikan JSON (Harga Wajar, Toleransi, Status)
    deactivate AI

    Back->>Back: 7. Simpan log transaksi ke tabel valuation_logs
    Back-->>Front: 8. Kembalikan Response Hasil Lengkap
    Front-->>User: 9. Render Dashboard Hasil Valuasi & Peta
```

---

## 5. SPESIFIKASI DAN PEMBAGIAN MODEL MACHINE LEARNING

| Parameter | Model 1: Valuasi Harga Wajar | Model 2: Deteksi Risiko Penawaran |
| :--- | :--- | :--- |
| **Penanggung Jawab** | **Muhammad Ikram** | **Kia Restu Nugraha** |
| **Tipe Pembelajaran** | *Supervised Learning - Regression* | *Supervised Learning - Classification* |
| **Algoritma Utama** | **eXtreme Gradient Boosting (XGBoost)** | **K-Nearest Neighbors (KNN)** / *Logistic Regression* |
| **Tugas Utama** | Menghitung estimasi nilai ekonomi riil suatu rumah berdasarkan fisik dan lokasi. | Menentukan apakah penawaran harga penjual aman secara finansial atau terindikasi *markup*. |
| **Variabel Masukan ($X$)** | 1. **Fisik Bangunan (Sesuai Batasan CP):**<br>• Luas tanah ($m^2$)<br>• Luas bangunan ($m^2$)<br>• Jumlah kamar tidur & kamar mandi<br>• Daya listrik<br>• Kapasitas garasi (jumlah mobil)<br>• Status kepemilikan SHM<br>• Lebar akses jalan (akses mobil bersamaan)<br>• Jumlah lantai (ada tingkat/tidak)<br><br>2. **Fitur Geospasial (Sesuai Batasan CP):**<br>• Jarak transportasi umum (MRT, KRL, TransJakarta)<br>• Jarak ke gerbang tol terdekat<br>• Wilayah administratif (Kecamatan)<br>• Jarak hidrografi (sungai & danau)<br>• Jarak ke bandara (Soekarno-Hatta / Halim)<br>• Jarak instansi pendidikan (SD/SMP/SMA/Kampus)<br>• Jarak ke Mall dan Pasar Besar | 1. Selisih persentase harga penawaran terhadap hasil estimasi XGBoost.<br>2. Komparasi kedekatan harga dengan cluster properti sekitar. |
| **Bentuk Output ($y$)** | **Nilai Nominal Rupiah (IDR)** *(contoh: Rp 1.450.000.000)* | **Label Kategori Multi-kelas:**<br>• *Undervalued*<br>• *Fair*<br>• *Overpriced* |
| **Target Evaluasi** | $R^2 > 0.75$ & $\text{MAPE} < 15\%$ | $\text{Accuracy} > 80\%$ & $\text{F1-Score} > 0.80$ |

---

## 6. KONTRAK DATA & FORMAT KOMUNIKASI API

### Endpoint Valuasi Properti
* **URL:** `POST http://localhost:8000/api/v1/property/evaluate`
* **Headers:** `Content-Type: application/json`

#### Request Payload Lengkap (Sesuai Batasan CP IKRAM.docx):
```json
{
  "spesifikasi_rumah": {
    "luas_tanah": 120,
    "luas_bangunan": 90,
    "kamar_tidur": 3,
    "kamar_mandi": 2,
    "daya_listrik_va": 2200,
    "garasi_mobil": 1,
    "shm_status": 1,
    "lebar_akses_jalan_mobil": 2,
    "jumlah_lantai": 1
  },
  "lokasi_geospasial": {
    "kecamatan": "Tebet",
    "jarak_mrt_km": 1.2,
    "jarak_krl_km": 0.8,
    "jarak_transjakarta_km": 0.4,
    "jarak_tol_terdekat_km": 1.9,
    "jarak_hidrografi_sungai_danau_km": 0.6,
    "jarak_bandara_km": 11.5,
    "jarak_sekolah_kampus_km": 0.5,
    "jarak_faskes_rs_km": 0.9,
    "jarak_mall_pasar_besar_km": 1.1
  },
  "harga_penawaran_penjual": 1750000000
}
```

#### Response Payload (FastAPI ke Laravel):
```json
{
  "status": "success",
  "data": {
    "hasil_valuasi": {
      "estimasi_harga_wajar": 1500000000,
      "batas_bawah_wajar": 1350000000,
      "batas_atas_wajar": 1650000000,
      "model_pemroses": "XGBoost Regressor (Ikram)"
    },
    "analisis_risiko": {
      "status_kewajaran": "Overpriced",
      "persentase_selisih": 16.67,
      "model_pemroses": "KNN Risk Classifier (Kia)",
      "keterangan": "Harga penawaran berada di atas batas toleransi kewajaran pasar."
    }
  }
}
```
