# Rencana Redesign UI/UX — ValuasiProperti Jakarta (Konsep Sinematik ala Ananta)

> **Tanggal:** 8 Desember 2026  
> **Status:** Draft Disetujui Konsep (Belum Dieksekusi)

---

## 1. Masalah Tampilan Saat Ini
1. **Halaman Beranda (`HomeTab.jsx`) terlalu panjang dan sesak** karena menumpuk *Hero 3D + Data Pasar lengkap (12 kartu fasilitas + 6 kartu rumah) + Tentang Kami + FAQ* dalam satu halaman vertikal.
2. **Duplikasi konten** dengan menu navigasi di Header (`Data Pasar`, `Tentang Kami`, `FAQ` sudah punya tab sendiri, sehingga tidak perlu diulang panjang di Beranda).
3. **Transisi antar-bagian masih statis**, belum ada efek *scroll storytelling* yang halus dan modern.

---

## 2. Konsep Baru yang Diinginkan

### A. Header (Navbar) & Tema Siang/Malam Terpadu
- **Tetap terlihat saat di-scroll** (`fixed` / `sticky`, tidak menghilang seperti di Ananta).
- Saat posisi paling atas: latar bersih solid/semi-transparan.
- Saat mulai di-scroll: berubah menjadi **transparan dengan efek kaca blur (`backdrop-blur` / glassmorphism)** yang halus, dan tetap mudah dibaca saat melewati section gelap maupun terang.
- **Toggle Bahasa (1 Tombol):** Tombol `ID / EN` digabung menjadi **1 tombol toggle** (klik sekali langsung beralih antara Bahasa Indonesia & Inggris).
- **Toggle Mode Siang / Malam di Header** (sebelah tombol bahasa): Mengubah tema **seluruh website sekaligus pencahayaan Rumah 3D** secara serentak dan mulus (`transition-colors duration-700`).
- **Canvas 3D Tanpa Container/Card:** Latar WebGL rumah 3D dibuat **transparan (`alpha: true`, tanpa kotak/border)** sehingga objek rumah 3D menyatu penuh (*seamless*) dengan latar belakang halaman baik di mode Siang maupun mode Malam.
- Semua fitur utama diakses rapi lewat menu di Header:
  - `Beranda` — Pengenalan platform, fitur utama, & alur cara kerja (sinematik, lega, tidak sesak).
  - `Kalkulator Valuasi` — Simulasi rumah 3D, peta lokasi, estimasi harga wajar, faktor penentu harga, & cetak PDF.
  - `Data Pasar` — Benchmark harga per wilayah/kecamatan, 12 kategori fasilitas umum, & katalog rumah pembanding.
  - `Metodologi` — Penjelasan indikator penilaian & cakupan data Jakarta.
  - `Tentang Kami` — Profil tim pengembang (Muhammad Ikram & Kia Restu Nugraha).
  - `FAQ` — Pertanyaan yang sering diajukan.

---

### B. Struktur Halaman Beranda (`HomeTab.jsx`) — Ringkas, Lega, & Sinematik
Halaman Beranda tidak lagi memuat daftar rumah, Tentang Kami, maupun FAQ secara penuh. Beranda cukup fokus memperkenalkan **apa itu web ini, apa saja fiturnya, dan bagaimana cara pakainya** dalam **4 babak visual**:

1. **Babak 1 — Hero Interaktif (Full-Viewport, Bersih & Minimalis)**
   - Judul utama + deskripsi singkat yang **umum & mudah dipahami** (tanpa istilah teknis atau angka-angka variabel/POI di Hero) + tombol CTA langsung (`Mulai Hitung Valuasi` & `Lihat Data Pasar`).
   - **Menghilangkan deretan angka statistik & variabel** (`11.267`, `636+`, `18 Variabel`, `OSRM`, `KNN-10`) di bagian bawah Hero agar tampilan super lega dan bersih.
   - Rumah 3D tampil **bersih tanpa tombol-tombol kontrol** (`360° Orbit`, `Tampak Depan`, `Putar`, `Siang`, dan 6 kartu setting di bawahnya dihilangkan dari Beranda; seluruh kontrol 3D tetap tersedia penuh di tab **Kalkulator Valuasi**). Rumah berputar pelan otomatis menyatu langsung dengan latar belakang halaman (tanpa container/card).

2. **Babak 2 — Transisi Gelap Sinematik / Typographic Interlude (Terinspirasi Ananta)**
   - Saat di-scroll turun, layar transisi mulus ke kanvas gelap dengan watermark outline raksasa **`JAKARTA`** di latar belakang.
   - Teks sorotan utama muncul dengan animasi *scale & fade* mengikuti posisi scroll: *"Penilaian Harga Rumah Berbasis Data Nyata, Bukan Tebakan."*

3. **Babak 3 — Showcase Fitur & Cara Kerja Geser Horizontal + Evolusi Rumah 3D (Terinspirasi Ananta)**
   - Saat user scroll di bagian ini, tampilan mengunci (*sticky*) lalu **bergeser ke samping (horizontal)** agar tidak menumpuk panjang ke bawah.
   - Menampilkan **4 kartu fitur & cara pakai** secara berurutan (dan di sisi visual, spesifikasi rumah 3D / tema suasana bisa berubah otomatis mengikuti progres scroll dari 1 lantai → 2 lantai → 3 lantai + suasana malam):
     1. **Atur Spesifikasi & Rumah 3D** — Ubah lantai, luas tanah/bangunan, garasi, & lebar jalan secara visual.
     2. **Tentukan Titik Lokasi di Peta** — Sistem otomatis mengukur jarak tempuh jalan ke 12 fasilitas kota & mengecek 10 rumah terdekat.
     3. **Estimasi Harga Wajar & Faktor Penentunya** — Dapatkan kisaran harga wajar, rentang toleransi `±15%`, dan rincian faktor penambah/pengurang harga dalam Rupiah.
     4. **Cek Kewajaran Harga Penjual & Data Pasar** — Bandingkan harga penawaran penjual dan unduh ringkasan laporan PDF.
   - Dilengkapi **garis skala / timeline progress bar** di bagian bawah yang ikut bergerak mengikuti scroll (ala HUD Ananta), plus tombol pintas di tiap kartu untuk langsung masuk ke fitur terkait.

4. **Babak 4 — Penutup CTA Ringkas**
   - Satu blok penutup yang bersih & elegan untuk mengarahkan pengguna memilih tujuan berikutnya: **Buka Kalkulator Valuasi** atau **Jelajahi Data Pasar** (tidak lagi menumpuk daftar rumah, profil tim, dan FAQ di Beranda).

---

## 3. Perapihan Halaman `Data Pasar` & Kartu Rumah (Akses Khusus via Menu Header)
- **Tidak lagi muncul di bawah Beranda**; hanya diakses saat pengguna mengklik menu **`Data Pasar`** di Header (atau tombol CTA `Lihat Data Pasar`).
- **Ringkasan Wilayah Lebih Ramping:** Filter Kota & Kecamatan 1 baris + **3 metrik utama** (*Pasaran/m² Wilayah*, *Harga Tengah Rumah*, *Rata-rata Ukuran LT/LB*), tanpa istilah `Spatial KNN-10`, `OSRM`, atau angka koordinat mentah.
- **12 Fasilitas Umum dalam Panel Lipat (*Collapsible*):** Default tertutup rapi dengan tombol **"Lihat Akses 12 Fasilitas Kawasan ▾"** agar daftar rumah langsung terlihat tanpa scroll panjang.
- **Kartu Rumah Minimalis (*Clean Card*):** Menampilkan Foto + Harga + Badge `SHM` + Lokasi (tanpa koordinat GPS) + Judul (maks 2 baris) + 1 baris ringkas (`LT • LB • KT • KM • Lantai`) + tombol **`Simulasikan di Kalkulator 3D`** (detail 8 jarak fasilitas disembunyikan di balik toggle kecil opsional agar kartu tidak penuh sesak).

---

## 4. Catatan Teknis & Sinkronisasi
- Animasi *scroll-linked* dibangun ringan menggunakan React + `position: sticky` + CSS `transform` berbasis rasio scroll (halus 60fps tanpa memberatkan WebGL 3D / Leaflet).
- Halaman **Kalkulator Valuasi**, **Data Pasar**, **Metodologi**, **Tentang Kami**, dan **FAQ** tetap menggunakan layout fungsional yang terang, bersih, dan responsif.
- Perubahan ini murni pada lapisan presentasi (*frontend*), tidak mengubah endpoint API maupun akurasi model **XGBoost Percobaan ke-5**.

---

## 5. Tahapan Pengerjaan (Roadmap Implementasi)

| Tahap | Fokus Pekerjaan | File Utama | Output yang Bisa Langsung Dicek |
| :--- | :--- | :--- | :--- |
| **Tahap 1** | **Fondasi Tema Siang/Malam Global & Header Baru** | `App.jsx`, `Navbar.jsx`, `index.css` | Header sticky transparan blur saat scroll, 1 tombol toggle `ID/EN`, 1 tombol toggle `Siang/Malam` yang mengubah tema seluruh halaman secara mulus. |
| **Tahap 2** | **Canvas 3D Transparan Menyatu Tanpa Card** | `InteractiveHouse3D.jsx` | Rumah 3D menyatu langsung dengan latar web (tanpa kotak/border) di mode Siang & Malam; mode bersih tanpa tombol setting untuk Beranda, kontrol penuh tetap ada di Kalkulator Valuasi. |
| **Tahap 3** | **Redesign Beranda Sinematik ala Ananta** | `HomeTab.jsx`, `id.json`, `en.json` | Beranda bersih (tanpa tumpukan Data Pasar/About/FAQ & tanpa angka variabel), Hero general, transisi gelap `JAKARTA`, showcase 4 fitur geser horizontal + timeline bar + evolusi rumah saat scroll, CTA penutup. |
| **Tahap 4** | **Perapihan Halaman `Data Pasar` & Kartu Rumah** | `MarketDataSection.jsx`, `ComparableListings.jsx` | Filter ramping + 3 metrik utama, 12 fasilitas dalam panel lipat (*collapsible*), kartu rumah minimalis tanpa koordinat & tumpukan teks teknis. |
| **Tahap 5** | **Uji Tampilan & Final Polish** | Semua tab frontend | Verifikasi kontras Siang/Malam, animasi scroll 60fps, tombol navigasi Header, dan bilingual ID/EN berjalan mulus. |

