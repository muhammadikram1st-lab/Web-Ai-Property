# Platform Smart Web Prediksi Valuasi Rumah di Jakarta (AI Property)
## Capstone Project 2026/2027
**Pengembang:**
- **Muhammad Ikram (41523010113):** Data Engineer, Spatial Feature Engineer, & AI Developer (Model Regresi XGBoost)
- **Kia Restu Nugraha (41523010117):** Fullstack Web Developer & AI Developer (Model Klasifikasi Risiko KNN)

---

## 1. Struktur Repositori Terpisah (Decoupled Monorepo)

```text
WebProperty/
├── docs/                 # Dokumen PRD, Arsitektur Sistem, System Design, & database_setup.sql
│   ├── PRD.md
│   ├── ARSITEKTUR_SISTEM.md
│   ├── SYSTEM_DESIGN.md
│   └── database_setup.sql
│
├── ai-service/           # Machine Learning Engine (Python FastAPI)
│   ├── app/
│   │   ├── main.py
│   │   ├── api/routes.py         # Endpoint POST /api/v1/property/evaluate
│   │   ├── core/config.py        # Port default 8001
│   │   ├── models/               # Letakkan xgboost_regressor.pkl & knn_classifier.pkl di sini
│   │   │   ├── model_runner.py   # Inference & Explainable AI SHAP factors
│   │   │   └── README.md
│   │   └── pipelines/            # Preprocessor & Spatial Feature Extractor
│   ├── requirements.txt
│   └── run.py
│
├── backend/              # REST API Server (Laravel 11)
│   ├── app/Http/Controllers/Api/ # ValuationController, AmenityController, DistrictController
│   ├── app/Services/             # SpatialCalculationService (GIS/Haversine) & AIServiceClient
│   ├── database/migrations/      # Migrations tabel districts, amenities, valuation_logs
│   ├── routes/api.php            # Endpoint API publik & internal
│   └── .env
│
├── frontend/             # Single Page Application (React + Vite + Tailwind CSS + Leaflet)
│   ├── src/
│   │   ├── components/           # Navbar, MapPicker, ValuationTab, ResultDashboard, FactSheetPDF, etc.
│   │   ├── locales/              # i18n In-Memory (id.json & en.json)
│   │   ├── services/api.js       # Client HTTP ke backend Laravel
│   │   └── App.jsx               # In-Memory SPA Navigation (Zero URL change)
│   ├── package.json
│   └── vite.config.js            # Proxy /api ke port 8000
│
└── run_all.bat           # Script 1-klik untuk menjalankan ketiga service sekaligus
```

---

## 2. Cara Menjalankan Aplikasi di VS Code

### Cara Cepat (1-Klik):
Cukup klik ganda file `run_all.bat` pada root proyek, atau jalankan di terminal:
```powershell
.\run_all.bat
```
Ketiga service akan berjalan otomatis di window terpisah:
1. **AI Service:** `http://localhost:8001` (Dokumentasi Swagger API di `http://localhost:8001/docs`)
2. **Backend API:** `http://localhost:8000`
3. **Frontend Web:** `http://localhost:5173`

---

### Cara Menjalankan Manual per Terminal di VS Code:

#### 1. Jalankan AI Service (Terminal 1)
```powershell
cd ai-service
python run.py
```

#### 2. Jalankan Backend Laravel (Terminal 2)
```powershell
cd backend
php artisan serve --port=8000
```
> **Catatan Sinkronisasi Database MySQL:**
> Jika ingin menggunakan MySQL lokal (phpMyAdmin), buka `backend/.env` dan ubah `DB_CONNECTION=mysql`, `DB_DATABASE=ai_property_jakarta`. Import skema `docs/database_setup.sql` melalui phpMyAdmin.

#### 3. Jalankan Frontend Web (Terminal 3)
```powershell
cd frontend
npm run dev
```
Buka browser pada: **`http://localhost:5173`**

---

## 3. Fitur Utama yang Sudah Terimplementasi

1. **In-Memory SPA Navigation (Tanpa Ubah URL):** Navigasi mulus antar modul (*Home*, *Valuasi*, *Features*, *About Us*, *Help & FAQ*).
2. **Split Screen Formulir & Peta Interaktif:**
   - Formulir 8 spesifikasi fisik bangunan & harga tawar penjual.
   - Peta interaktif Leaflet dengan pencarian alamat (*geocoding*), *draggable marker*, dan deteksi otomatis kecamatan DKI Jakarta.
3. **Dual Machine Learning Engine:**
   - Estimasi harga pasar wajar dalam nominal Rupiah (**Model XGBoost - Ikram**).
   - Klasifikasi kewajaran penawaran (*Fair*, *Overpriced*, *Undervalued*) (**Model KNN - Kia**).
   - Rentang batas toleransi pasar (Batas Bawah dan Batas Atas).
4. **Explainable AI (SHAP Insights):** Menampilkan faktor utama pendorong harga (akses stasiun transit, luas bangunan, lebar akses jalan).
5. **Matriks Aksesibilitas Spasial Mikro:** Jarak terhitung ke stasiun KRL, MRT, TransJakarta, gerbang tol, sekolah, RS, dan bandara.
6. **Mekanisme Fallback Otomatis (Robust):** Jika koneksi routing luar mengalami kendala, sistem seketika menghitung jarak garis lurus (*Haversine Formula*) secara lokal dari database tanpa memicu error 500.
7. **Bilingual Instan (ID / EN):** Penggantian bahasa langsung di memori tanpa memuat ulang aset atau peta.
8. **Ekspor Ringkasan PDF 1 Halaman A4:** Menghasilkan laporan formal ringkas hasil evaluasi properti yang siap dicetak/disimpan sebagai referensi pembanding (*second opinion*).
