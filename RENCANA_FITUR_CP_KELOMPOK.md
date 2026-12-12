# Rencana Pengembangan Fitur Capstone Project (CP) Kelompok
## Ekosistem Closed-Loop Valuasi AI, Simulasi KPR, Papan Iklan Gratis Terverifikasi, & Admin MLOps

> **Tanggal Penyusunan:** 12 Desember 2026  
> **Tim Pengembang:** Muhammad Ikram & Kia Restu Nugraha  
> **Status:** Blueprint Konsep Disepakati (Dalam Eksekusi Bertahap)  
> **Standar Desain UI/UX Wajib (Semua Fase):** Tampilan profesional, bersih, dan minimalis (palet netral *slate* + aksen tunggal *violet* selaras identitas web, menggunakan ikon vektor tipis Lucide, **tanpa warna-warni berlebihan dan tanpa penggunaan emoji**).

---

## 1. Konteks Akademik & Pemisahan Dokumen Laporan

Pengembangan fitur tambahan ini dirancang agar **tidak mengganggu Laporan Penelitian Individu** yang sudah berjalan:

1. **Laporan Penelitian / Skripsi Individu:**
   - Fokus murni pada eksperimen ilmiah *Machine Learning* & fitur geospasial (dataset, *preprocessing*, pelatihan model, pengujian metrik akurasi).
   - **Tidak perlu menambahkan pembahasan Login / Papan Iklan / CRUD Admin** pada laporan penelitian individu, karena fitur Kalkulator Valuasi utama tetap dapat diakses publik tanpa login (*zero-friction*).
2. **Laporan Capstone Project (CP) Kelompok:**
   - Fokus pada rekayasa perangkat lunak (*Software Engineering*) & produk sistem utuh: arsitektur multi-role, autentikasi, alur moderasi data, integrasi fitur Valuasi + KPR, serta pemeliharaan akurasi model (*MLOps Lite*).

---

## 2. Visi Konsep: *Closed-Loop AI PropTech Ecosystem*

Platform tidak hanya menjadi kalkulator satu arah, tetapi menjadi **papan iklan rumah gratis yang terverifikasi** di DKI Jakarta yang sekaligus menyuplai data pasar baru berkualitas untuk menjaga akurasi model AI dari waktu ke waktu:

```mermaid
flowchart LR
    A["Pengunjung / Member"] -->|"1. Cek Valuasi 3D + KPR"| B["Dual AI Engine (XGBoost + KNN + KPR)"]
    C["Member (Pemilik Rumah)"] -->|"2. Pasang Iklan Rumah Gratis"| D["Antrean Moderasi (Status: Pending)"]
    D -->|"3. Verifikasi + Cek Anomali AI"| E["Admin Panel"]
    E -->|"Approve"| F["Tayang di Data Pasar & Pin Peta"]
    F -->|"4. Pool Data Terverifikasi"| G["Evaluasi & Retraining Model di Web"]
    G -->|"Compare Akurasi OK"| B
```

---

## 3. Pembagian Aktor & Hak Akses (3 Role)

### A. Guest / Pengunjung Publik (Tanpa Login)
Tetap bebas menggunakan fitur inti tanpa hambatan registrasi:
- Menggunakan **Simulasi Rumah 3D Interaktif** & **Kalkulator Valuasi AI** (estimasi harga wajar, rentang ±15%, faktor penentu harga/SHAP, dan status kewajaran harga).
- Menggunakan fitur **Simulasi KPR** (modul Kia).
- Menjelajahi katalog rumah dijual & benchmark kecamatan di menu **Data Pasar**.
- Mengunduh/mencetak ringkasan **Laporan Valuasi PDF (1 Halaman A4)**.
- Mengklik tombol **Hubungi Pemilik via WhatsApp** pada iklan rumah yang sudah tayang.

### B. Registered User / Member (Wajib Login)
Memiliki semua akses *Guest*, ditambah fitur personal & pemasangan iklan gratis:
1. **Pasang Iklan Rumah Gratis (*Free Listing Board*):**
   - Mengisi spesifikasi fisik bangunan, memilih titik lokasi di peta Jakarta, mengunggah foto rumah, mengisi deskripsi singkat, harga penawaran, dan nomor WhatsApp aktif.
   - *Live AI Price Check:* Saat mengisi harga jual, sistem otomatis menampilkan indikator apakah harga yang dipasang tergolong *Harga Wajar*, *Di Atas Pasaran*, atau *Di Bawah Pasaran* untuk kecamatan tersebut.
2. **Dashboard / Aktivitas User (3 Tab Riwayat):**
   - **Tab 1 — Riwayat Valuasi & Simulasi KPR Saya:** Daftar seluruh perhitungan valuasi/pencarian yang pernah dilakukan saat login; bisa dibuka kembali ke Kalkulator 3D atau dicetak ulang ke PDF kapan saja.
   - **Tab 2 — Iklan Rumah Saya (Riwayat Pendaftaran Rumah & Kontrol Status Laku):** Memantau status pengajuan sekaligus mematikan iklan saat rumah sudah laku/batal dijual:
     - `Menunggu Verifikasi` (*Pending* — dapat diedit/dibatalkan sebelum diverifikasi)
     - `Tayang` (*Approved* — dilengkapi 3 tombol aksi pemilik: **Edit Harga**, **✅ Tandai Sudah Terjual (Sold)**, dan **🗑️ Tarik / Hapus Iklan**)
     - `Ditolak / Perlu Revisi` (*Rejected* — menampilkan alasan/catatan dari Admin agar bisa diperbaiki & diajukan ulang)
     - `Terjual` (*Sold* — begitu pemilik klik *Tandai Sudah Terjual* [opsional mengisi harga deal akhir], **iklan & nomor WhatsApp pemilik otomatis langsung hilang dari katalog publik Data Pasar** agar tidak dihubungi pembeli lagi, namun data spek & harganya tetap tersimpan aman di backend sebagai *golden market data* untuk referensi AI)
     - `Ditarik / Batal Jual` (*Withdrawn / Soft-Deleted* — hilang penuh dari katalog publik dan tidak diikutkan ke data *retraining* baru)
   - **Tab 3 — Rumah Favorit / Tersimpan (♥ Bookmark):** Menyimpan iklan rumah menarik dari menu *Data Pasar* untuk dibandingkan nanti.

### C. Admin (Login Khusus Pengelola)
Memiliki akses ke **Halaman Admin Dashboard** dengan 3 modul utama:
1. **Modul Verifikasi Pendaftaran Rumah (*Listing Moderation*):**
   - Melihat antrean iklan baru (`pending`) lengkap dengan foto, titik peta, spesifikasi, dan **Indikator Deteksi Anomali AI** (peringatan otomatis jika harga/luas tidak masuk akal atau titik berada di luar DKI Jakarta).
   - Aksi **Setujui (*Approve*)** atau **Tolak (*Reject*)** disertai catatan alasan penolakan.
2. **Modul Monitoring Website (*Analytics Dashboard*):**
   - Total valuasi yang dijalankan pengguna (harian/mingguan), jumlah member, jumlah iklan aktif vs menunggu verifikasi.
   - Statistik kecamatan DKI Jakarta yang paling sering dicari & distribusi status harga (*Fair*, *Overpriced*, *Undervalued*).
   - Manajemen data master (`property_listings`, `districts`, dan `amenities`).
3. **Modul Kesehatan Model, *Retraining*, & Backup Dataset (*MLOps Lite & Dataset Vault*):**
   - **Uji Akurasi Pasar Terbaru (*Model Drift Check*):** Menguji seberapa akurat model aktif saat ini ketika memprediksi data iklan rumah baru yang sudah terverifikasi (`approved`), menampilkan metrik $R^2$, MAE, dan Median Error (%).
   - **Running Training Ulang (*Retrain Candidate*):** Menjalankan pelatihan kandidat model baru di FastAPI menggunakan gabungan dataset dasar + data iklan baru berstatus `approved`.
   - **Compare & Apply / Rollback:** Menampilkan tabel perbandingan skor **Model Aktif** vs **Kandidat Model Baru**. Admin memilih apakah ingin menerapkan model baru atau mempertahankan/mengembalikan (*rollback*) model sebelumnya.
   - **Backup & Snapshot Dataset Utama (*Dataset Vault*):**
     - *Immutable Baseline (`v1.0 Original`):* Dataset asli hasil penelitian awal dikunci permanen (*read-only*) agar tidak pernah rusak/hilang.
     - *Auto-Snapshot Berpasangan:* Setiap kali *retraining* dijalankan, sistem otomatis menyimpan 1 paket snapshot (`dataset_merged.csv` + `spatial_knn_reference.csv` + file model `.joblib`/`.pkl` + `metadata.json`) ke folder arsip versi.
     - *1-Klik Export / Download ke Laptop Admin:* Admin dapat mengunduh **Dataset Asli (`.csv`)**, **Data Iklan Baru Terverifikasi (`.csv`)**, **Dataset Gabungan Terbaru (`.csv`)**, atau **Full Bundle Backup (`.zip`)** kapan saja.
     - *1-Klik Restore Snapshot:* Mengembalikan pasangan dataset referensi & model aktif ke versi snapshot mana pun (termasuk kembali ke `v1.0 Original`) secara instan.

---

## 4. Alur Pengguna (*User Flow*) & Alur Pengelola (*Admin Flow*)

### 4.1 User Flow A — Pencari Rumah & Pengguna Valuasi AI + KPR (*Guest* maupun *Member*)

```mermaid
flowchart TD
    U1["Buka Website ValuasiProperti"] --> U2{"Pilih Tujuan"}
    U2 -->|"Cek Harga Rumah"| U3["Kalkulator Valuasi 3D & Peta Lokasi"]
    U2 -->|"Cari Rumah Dijual"| U4["Jelajah Katalog Data Pasar Jakarta"]
    U4 -->|"Klik Simulasikan 3D"| U3
    U4 -->|"Cocok dengan Iklan"| U5["Klik Hubungi Pemilik via WhatsApp"]
    U4 -->|"Klik Simpan Favorit"| U6{"Sudah Login?"}
    U3 --> U7["Atur Spek 3D + Pin Peta + Harga Tawar"]
    U7 --> U8["Hasil Estimasi AI + Kewajaran Harga + Simulasi KPR"]
    U8 --> U9["Unduh / Cetak Laporan PDF A4"]
    U8 --> U10{"Sudah Login?"}
    U6 -->|"Belum"| U11["1-Klik Login Google / Email"]
    U11 --> U12["Tersimpan di Tab Rumah Favorit"]
    U6 -->|"Sudah"| U12
    U10 -->|"Sudah"| U13["Otomatis Masuk Tab Riwayat Valuasi & KPR Saya"]
    U10 -->|"Belum"| U14["Selesai sebagai Guest / Opsional Login untuk Simpan"]
```

**Urutan Langkah Singkat:**
1. User membuka web (tanpa wajib login) dan bisa langsung memilih **Kalkulator Valuasi 3D** atau melihat rumah dijual di **Data Pasar**.
2. Dari kartu rumah di *Data Pasar*, user bisa klik **"Simulasikan di Kalkulator 3D"** (spek & titik lokasi otomatis terisi), klik **Hubungi via WhatsApp**, atau klik **♥ Favorit**.
3. Setelah menekan **Hitung Valuasi**, sistem menampilkan kisaran harga wajar, alasan naik/turun harga, status kewajaran harga penjual, serta **Simulasi Cicilan KPR**, lengkap dengan tombol **Cetak PDF**.
4. Jika user masuk dengan **1-Klik Google**, seluruh riwayat valuasi/KPR dan rumah favorit otomatis tersimpan di menu **Aktivitas Saya**.

---

### 4.2 User Flow B — Pemilik Rumah / Pemasang Iklan Gratis (*Member*)

```mermaid
flowchart TD
    S1["Klik Pasang Iklan Rumah Gratis"] --> S2{"Sudah Login?"}
    S2 -->|"Belum"| S3["1-Klik Login Google / Email"]
    S2 -->|"Sudah"| S4["Isi Form Rumah + Pilih Titik Peta + Upload Foto + No. WA"]
    S3 --> S4
    S4 --> S5["Live AI Price Check Muncul Otomatis"]
    S5 --> S6["Submit Iklan -> Status: Menunggu Verifikasi"]
    S6 --> S7{"Keputusan Admin"}
    S7 -->|"Ditolak + Catatan"| S8["Muncul Alasan di Tab Iklan Saya -> Edit & Ajukan Ulang"]
    S8 --> S6
    S7 -->|"Disetujui"| S9["Status: Tayang di Data Pasar & Pin Peta Pembanding"]
    S9 --> S10["Calon Pembeli Menghubungi via WhatsApp"]
    S10 --> S11{"Kondisi Rumah Selanjutnya"}
    S11 -->|"Rumah Laku"| S12["Klik Tandai Sudah Terjual + Opsional Harga Deal"]
    S12 --> S13["Hilang dari Katalog Publik & WA Diputus, Tersimpan jadi Data Referensi AI"]
    S11 -->|"Batal Jual"| S14["Klik Tarik / Hapus Iklan"]
    S14 --> S15["Hilang Penuh dari Publik & Tidak Masuk Data Training"]
```

**Urutan Langkah Singkat:**
1. Pemilik rumah klik **Pasang Iklan Gratis** → jika belum login, cukup **1-Klik Lanjutkan dengan Google**.
2. Mengisi form spesifikasi bangunan, menaruh pin lokasi di peta Jakarta, mengunggah foto rumah, dan mengisi nomor WhatsApp.
3. Saat mengisi harga jual, sistem otomatis memberi *preview* **Live AI Price Check** (*Harga Wajar / Di Atas Pasaran / Di Bawah Pasaran*) sebagai panduan pemilik rumah.
4. Setelah di-*submit*, iklan masuk ke tab **Iklan Rumah Saya** dengan status `Menunggu Verifikasi`.
5. Jika **Ditolak**, pemilik melihat catatan revisi dari Admin dan bisa memperbaiki lalu mengajukan ulang; jika **Disetujui**, iklan resmi tayang di *Data Pasar* & peta pembanding.
6. Saat rumah sudah laku, pemilik cukup klik **✅ Tandai Sudah Terjual** → iklan & nomor WA langsung hilang dari tampilan publik (bebas spam chat), namun data transaksinya tetap aman di backend sebagai referensi pasar AI.

---

### 4.3 Admin Flow — Moderasi Iklan, Monitoring, Backup Dataset, & *Retraining* Model

```mermaid
flowchart TD
    A1["Login sebagai Admin"] --> A2["Buka Halaman Admin Dashboard"]
    A2 --> A3["1. Modul Verifikasi Iklan"]
    A2 --> A4["2. Modul Monitoring Web"]
    A2 --> A5["3. Modul MLOps & Backup Dataset"]

    A3 --> A6["Cek Antrean Iklan Pending + Indikator Anomali AI"]
    A6 --> A7{"Data Valid & Wajar?"}
    A7 -->|"Tidak / Spam"| A8["Klik Reject + Tulis Catatan Revisi ke User"]
    A7 -->|"Valid"| A9["Klik Approve -> Tayang Publik & Masuk Pool Data Terverifikasi"]

    A4 --> A10["Pantau Statistik Valuasi, Kecamatan Populer, & Kelola Master Data"]

    A5 --> A11["Download Backup CSV / ZIP Dataset Utama Kapan Saja"]
    A5 --> A12["Klik Cek Akurasi Pasar Baru pada Data Approved"]
    A12 --> A13["Klik Jalankan Retraining -> Auto-Snapshot Versi Dataset + Latih Kandidat Model"]
    A13 --> A14{"Bandingkan Skor R2 & Error Model Lama vs Baru"}
    A14 -->|"Akurasi Bagus / Naik"| A15["Klik Aktifkan Model Baru"]
    A14 -->|"Kurang Bagus"| A16["Pertahankan Model Lama / 1-Klik Restore ke v1.0 Original"]
```

**Urutan Langkah Singkat:**
1. **Verifikasi Iklan:** Admin memeriksa iklan berstatus `Pending` dibantu peringatan otomatis dari AI (misal koordinat di luar Jakarta atau rasio harga/luas tidak wajar), lalu menekan **Approve** atau **Reject + catatan**.
2. **Monitoring Website:** Admin memantau aktivitas harian platform (jumlah valuasi, iklan aktif, kecamatan teramai, proporsi rumah *Overpriced/Fair/Undervalued*) serta bisa men-*take down* iklan jika diperlukan.
3. **Backup Dataset (*Dataset Vault*):** Admin sewaktu-waktu dapat menekan **1-Klik Download** untuk menyimpan dataset utama (`v1.0 Baseline`), data iklan baru terverifikasi, dataset gabungan (`.csv`), atau bundel penuh (`.zip`) ke komputer lokal.
4. **Evaluasi & *Retraining* Aman:** Admin menguji akurasi model terhadap data iklan `Approved` terbaru (*drift check*) → menekan **Jalankan Retraining** (sistem otomatis membuat *snapshot* dataset + melatih kandidat model) → membandingkan skor $R^2$ & Error model lama vs baru → memilih **Aktifkan Model Baru** atau **Restore ke `v1.0 Original`**.

---

## 5. Tiga Aturan Keamanan Teknis (*Engineering Guardrails*)

1. **Anti-Data Poisoning (Filter Data Training):**
   - Input percobaan dari pengunjung di Kalkulator Valuasi (`valuation_logs`) **TIDAK BOLEH** dipakai untuk melatih ulang model karena rawan angka iseng.
   - Hanya data dari `property_listings` yang **sudah diverifikasi dan di-*Approve* oleh Admin** yang boleh dipakai untuk menguji akurasi pasar baru dan *retraining* model.
2. **Safe Model Versioning (*Compare Before Swap*):**
   - Proses training dari web tidak langsung menimpa file model utama (`.joblib` / `.pkl`). Kandidat model disimpan terpisah beserta file log metriknya, dan baru diaktifkan jika Admin menekan tombol **Terapkan Model** (model lama tetap disimpan sebagai cadangan *rollback*).
3. **Komunikasi Penjual-Pembeli Ringan via WhatsApp:**
   - Tidak perlu membangun sistem *live chat* atau *payment gateway* di dalam web agar lingkup pengerjaan tetap fokus. Setiap iklan terverifikasi menampilkan tombol langsung `wa.me/628xxx` dengan pesan otomatis berisi judul rumah dari ValuasiProperti.

---

## 6. Rancangan Pengembangan Skema Database (Melanjutkan Skema Saat Ini)

Memanfaatkan tabel yang sudah ada di `backend/database/migrations/` tanpa merusak 636 data awal:

### 1. Update Tabel `users`
- Tambah `role` (`enum/string`: `'user'` default, `'admin'`)
- Tambah `google_id` (`string`, nullable, unique — untuk **1-Klik Login dengan Google**)
- Tambah `avatar_url` (`string`, nullable — otomatis mengambil foto profil akun Google user untuk ditampilkan di Navbar)
- Ubah `password` menjadi `nullable` (agar user yang masuk lewat Google tidak dipaksa membuat password manual)
- Tambah `phone_whatsapp` (`string`, nullable — cukup diminta saat user pertama kali hendak memasang iklan rumah)

### 2. Update Tabel `valuation_logs` (Untuk Riwayat Pencarian/Valuasi User)
- Tambah `user_id` (`foreignId`, nullable, `onDelete('set null')`) — `null` jika Guest, terisi jika User login.
- *(Opsional sinkronisasi fitur Kia)* Kolom ringkasan parameter simulasi KPR (`dp_amount`, `tenor_years`, `interest_rate`, `monthly_installment`, nullable).

### 3. Update Tabel `property_listings` (Untuk Papan Iklan Gratis & Moderasi)
- Tambah `user_id` (`foreignId`, nullable) — `null` untuk 636 data awal scraping, terisi untuk iklan kiriman member.
- Tambah `verification_status` (`string`, default `'approved'` untuk data lama; `'pending'`, `'approved'`, `'rejected'`, `'sold'`, `'withdrawn'` untuk iklan member — hanya status `'approved'` yang tampil di katalog iklan aktif publik).
- Tambah `sold_price` (`unsignedBigInteger`, nullable — opsional harga transaksi akhir saat pemilik menandai rumah sudah laku) & `sold_at` (`timestamp`, nullable).
- Tambah `description` (`text`, nullable).
- Tambah `contact_whatsapp` (`string`, nullable).
- Tambah `admin_note` (`text`, nullable — alasan penolakan/revisi).
- Tambah `verified_by` & `verified_at` (nullable).
- Tambah `included_in_training` (`boolean`, default `false` — penanda apakah listing baru sudah ikut masuk ke batch *retraining*).

### 4. Tabel Baru `saved_listings` (Untuk Bonus Fitur Favorit / Bookmark ♥)
- `id`, `user_id`, `property_listing_id`, `created_at` (unique composite `[user_id, property_listing_id]`).

### 5. Tabel Baru `model_training_runs` (Untuk Log Evaluasi & Retraining di Admin)
- `id`, `triggered_by` (admin `user_id`), `base_sample_count`, `added_verified_count`, `old_r2`, `new_r2`, `old_mape`, `new_mape`, `artifact_path`, `status` (`candidate`, `active`, `archived`), `created_at`.

---

## 7. Rancangan Endpoint API Tambahan

### Backend Laravel (`/api/...`)
- **Auth (Laravel Sanctum + Google OAuth 2.0):**
  - `POST /api/auth/google` — **1-Klik Masuk/Daftar dengan Google** (verifikasi Google ID Token dari Google Identity Services, otomatis *find-or-create* akun member + ambil nama & foto profil, lalu langsung mengembalikan token Sanctum tanpa perlu isi form registrasi)
  - `POST /api/auth/register` — Registrasi manual email & password (alternatif)
  - `POST /api/auth/login` — Login manual member / admin (mengembalikan token & role)
  - `POST /api/auth/logout` & `GET /api/auth/me`
- **Member Area (Butuh Token Login):**
  - `GET /api/me/valuations` — Riwayat valuasi & simulasi KPR milik user
  - `GET /api/me/listings` — Riwayat iklan rumah yang didaftarkan user
  - `POST /api/me/listings` — Submit pendaftaran iklan rumah gratis baru (upload foto + koordinat + spek -> status `pending`)
  - `PATCH /api/me/listings/{id}` — Edit iklan / tandai `sold`
  - `GET /api/me/saved-listings` & `POST /api/me/saved-listings/{listingId}/toggle` — Daftar & toggle bookmark rumah favorit (♥)
- **Admin Area (Middleware `role:admin`):**
  - `GET /api/admin/overview` — Statistik monitoring website
  - `GET /api/admin/listings?status=pending` — Daftar antrean verifikasi rumah
  - `POST /api/admin/listings/{id}/verify` — Approve / Reject iklan beserta `admin_note`
  - `GET /api/admin/ml/status` — Cek metrik model aktif & evaluasi akurasi terhadap iklan `approved` terbaru
  - `POST /api/admin/ml/retrain` — Trigger pelatihan kandidat model baru ke FastAPI (otomatis membuat snapshot dataset)
  - `POST /api/admin/ml/activate/{runId}` — Aktifkan kandidat model terpilih / rollback beserta snapshot dataset-nya
  - `GET /api/admin/datasets/snapshots` — Daftar riwayat versi/snapshot dataset utama & ukurannya
  - `POST /api/admin/datasets/snapshots` — Buat backup snapshot manual
  - `GET /api/admin/datasets/export?type=baseline|verified|merged|full_zip` — Download langsung backup dataset `.csv` / `.zip` ke komputer Admin

### AI Service Python FastAPI (`/api/v1/...`)
- `POST /api/v1/model/evaluate-new-data` — Menghitung skor akurasi model aktif terhadap kumpulan data iklan baru terverifikasi (*drift check*).
- `POST /api/v1/model/retrain` — Membuat snapshot dataset gabungan, melatih kandidat model baru, dan mengembalikan perbandingan metrik lama vs baru tanpa langsung menimpa model aktif.
- `POST /api/v1/model/promote` — Mengaktifkan pasangan versi model & referensi dataset yang disetujui Admin (atau *restore* ke versi lama / `v1.0 Original`).
- `GET /api/v1/datasets/download` — Streaming file backup dataset (`.csv` / `.zip`) ke backend Admin.

---

## 8. Roadmap Pengerjaan Bertahap (Supaya Mudah Dicicil)

| Fase | Fokus Fitur | Estimasi Lingkup |
| :--- | :--- | :--- |
| **Fase 1** | **Autentikasi, Login Google 1-Klik, & Role (`Guest`, `Member`, `Admin`)** | Migration kolom `role` + `google_id` + `avatar_url`, tombol **"Lanjutkan dengan Google"** (Google Identity Services / `GOOGLE_CLIENT_ID`) + login email/password Laravel Sanctum, seeder akun Admin default, tampilan foto profil/akun di Navbar. |
| **Fase 2** | **Riwayat User & Bookmark Favorit (♥)** | Kaitkan `valuation_logs` ke `user_id` saat login, bangun halaman **Aktivitas Saya** (Tab Riwayat Valuasi & Tab Rumah Favorit), tombol ♥ di kartu rumah *Data Pasar*. |
| **Fase 3** | **Form Pasang Iklan Rumah Gratis (Sisi User)** | Form input iklan + upload foto + pilih titik peta + *Live AI Price Check* + nomor WhatsApp, serta Tab **Iklan Rumah Saya** beserta badge status verifikasi. |
| **Fase 4** | **Admin Dashboard: Verifikasi Iklan & Monitoring Web** | Halaman khusus Admin: ringkasan analitik website, antrean *Approve / Reject* iklan dengan catatan & indikator anomali AI, otomatis tayang di *Data Pasar* saat *Approved*. |
| **Fase 5** | **Admin MLOps Lite & Backup Dataset Vault** | Endpoint evaluasi *drift*, *retraining*, & *auto-snapshot* di FastAPI + UI perbandingan metrik Model Lama vs Baru + tabel **Backup/Download Dataset (`.csv`/`.zip`) & 1-Klik Restore `v1.0 Original`** di Admin Dashboard. |
