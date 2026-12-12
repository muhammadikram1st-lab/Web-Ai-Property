-- ==============================================================================
-- DATABASE SCHEMA & INITIAL SEED: AI PROPERTY JAKARTA
-- Dibuat untuk sinkronisasi database antara Muhammad Ikram & Kia Restu Nugraha
-- Kompatibel dengan MySQL 8.x / MariaDB & phpMyAdmin Import
-- ==============================================================================

CREATE DATABASE IF NOT EXISTS `ai_property_jakarta` 
CHARACTER SET utf8mb4 
COLLATE utf8mb4_unicode_ci;

USE `ai_property_jakarta`;

-- ------------------------------------------------------------------------------
-- 1. TABEL: districts (Master Wilayah Kota & Kecamatan DKI Jakarta)
-- ------------------------------------------------------------------------------
DROP TABLE IF EXISTS `amenities`;
DROP TABLE IF EXISTS `valuation_logs`;
DROP TABLE IF EXISTS `districts`;

CREATE TABLE `districts` (
    `id` INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    `name` VARCHAR(100) NOT NULL COMMENT 'Nama Kecamatan, contoh: Tebet, Kebayoran Baru',
    `city` VARCHAR(100) NOT NULL COMMENT 'Jakarta Selatan, Jakarta Pusat, dll.',
    `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    UNIQUE KEY `uk_district_city` (`name`, `city`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ------------------------------------------------------------------------------
-- 2. TABEL: amenities (Cache Titik Koordinat Fasilitas Publik Geospasial)
-- ------------------------------------------------------------------------------
CREATE TABLE `amenities` (
    `id` INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    `district_id` INT UNSIGNED NULL,
    `name` VARCHAR(150) NOT NULL COMMENT 'Nama fasilitas, contoh: Stasiun Tebet, Gerbang Tol Kuningan 1',
    `category` ENUM(
        'mrt', 
        'krl', 
        'transjakarta', 
        'toll', 
        'school', 
        'hospital', 
        'mall', 
        'water', 
        'airport'
    ) NOT NULL COMMENT 'Kategori simpul fasilitas geospasial',
    `latitude` DECIMAL(10, 8) NOT NULL,
    `longitude` DECIMAL(11, 8) NOT NULL,
    `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX `idx_amenities_category` (`category`),
    INDEX `idx_amenities_coords` (`latitude`, `longitude`),
    CONSTRAINT `fk_amenities_district` FOREIGN KEY (`district_id`) 
        REFERENCES `districts` (`id`) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ------------------------------------------------------------------------------
-- 3. TABEL: valuation_logs (Penyimpanan Histori Input Pengguna & Prediksi AI)
-- ------------------------------------------------------------------------------
CREATE TABLE `valuation_logs` (
    `id` CHAR(36) NOT NULL PRIMARY KEY COMMENT 'UUID unik transaksi evaluasi',
    `district_id` INT UNSIGNED NULL,
    `address_text` VARCHAR(255) NULL COMMENT 'Alamat pencarian yang diinput pengguna',
    `user_latitude` DECIMAL(10, 8) NOT NULL,
    `user_longitude` DECIMAL(11, 8) NOT NULL,
    
    -- Atribut Fisik Bangunan (Sesuai Batasan CP Ikram)
    `land_area` DECIMAL(8, 2) NOT NULL COMMENT 'Luas tanah (m2)',
    `building_area` DECIMAL(8, 2) NOT NULL COMMENT 'Luas bangunan (m2)',
    `bedrooms` TINYINT UNSIGNED NOT NULL COMMENT 'Jumlah kamar tidur',
    `bathrooms` TINYINT UNSIGNED NOT NULL COMMENT 'Jumlah kamar mandi',
    `electricity_va` INT UNSIGNED NOT NULL COMMENT 'Daya listrik PLN (VA)',
    `garage_code` TINYINT UNSIGNED NOT NULL DEFAULT 0 COMMENT '0: Tanpa garasi, 1: Muat 1 mobil, 2: Muat >= 2 mobil',
    `shm_code` TINYINT UNSIGNED NOT NULL DEFAULT 1 COMMENT '0: Non-SHM / Orang lain, 1: SHM nama sendiri',
    `road_width_code` TINYINT UNSIGNED NOT NULL DEFAULT 1 COMMENT '0: Gang motor, 1: Akses 1 mobil, 2: Akses >= 2 mobil',
    `floors` TINYINT UNSIGNED NOT NULL DEFAULT 1 COMMENT 'Jumlah tingkat lantai',
    
    -- Fitur Geospasial Terhitung (Jarak rute / Haversine dalam kilometer)
    `dist_mrt_km` DECIMAL(6, 2) NULL,
    `dist_krl_km` DECIMAL(6, 2) NULL,
    `dist_transjakarta_km` DECIMAL(6, 2) NULL,
    `dist_toll_km` DECIMAL(6, 2) NULL,
    `dist_water_km` DECIMAL(6, 2) NULL,
    `dist_airport_km` DECIMAL(6, 2) NULL,
    `dist_school_km` DECIMAL(6, 2) NULL,
    `dist_hospital_km` DECIMAL(6, 2) NULL,
    `dist_mall_km` DECIMAL(6, 2) NULL,
    
    -- Hasil Evaluasi AI (XGBoost Ikram & KNN Kia)
    `offered_price` BIGINT UNSIGNED NULL COMMENT 'Harga penawaran dari penjual (opsional)',
    `predicted_fair_price` BIGINT UNSIGNED NOT NULL COMMENT 'Hasil prediksi harga wajar XGBoost (Rp)',
    `price_lower_bound` BIGINT UNSIGNED NOT NULL COMMENT 'Batas bawah toleransi wajar (-10% / -15%)',
    `price_upper_bound` BIGINT UNSIGNED NOT NULL COMMENT 'Batas atas toleransi wajar (+10% / +15%)',
    `risk_status` ENUM('Fair', 'Overpriced', 'Undervalued') NULL COMMENT 'Hasil klasifikasi model KNN Kia',
    `deviation_pct` DECIMAL(5, 2) NULL COMMENT 'Persentase selisih harga tawar thd harga wajar',
    `top_factors_json` JSON NULL COMMENT 'Faktor penentu utama SHAP dalam bentuk JSON',
    
    `ip_address` VARCHAR(45) NULL,
    `user_agent` VARCHAR(255) NULL,
    `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    INDEX `idx_valuation_created` (`created_at`),
    INDEX `idx_valuation_status` (`risk_status`),
    CONSTRAINT `fk_valuation_district` FOREIGN KEY (`district_id`) 
        REFERENCES `districts` (`id`) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ------------------------------------------------------------------------------
-- 4. SEED DATA AWAL: Sampel Kecamatan DKI Jakarta
-- ------------------------------------------------------------------------------
INSERT INTO `districts` (`name`, `city`) VALUES
('Tebet', 'Jakarta Selatan'),
('Kebayoran Baru', 'Jakarta Selatan'),
('Kebayoran Lama', 'Jakarta Selatan'),
('Cilandak', 'Jakarta Selatan'),
('Mampang Prapatan', 'Jakarta Selatan'),
('Pasar Minggu', 'Jakarta Selatan'),
('Setiabudi', 'Jakarta Selatan'),
('Pancoran', 'Jakarta Selatan'),
('Jagakarsa', 'Jakarta Selatan'),
('Pesanggrahan', 'Jakarta Selatan'),
('Menteng', 'Jakarta Pusat'),
('Tanah Abang', 'Jakarta Pusat'),
('Gambir', 'Jakarta Pusat'),
('Senen', 'Jakarta Pusat'),
('Cempaka Putih', 'Jakarta Pusat'),
('Kemayoran', 'Jakarta Pusat'),
('Sawah Besar', 'Jakarta Pusat'),
('Johar Baru', 'Jakarta Pusat'),
('Kebon Jeruk', 'Jakarta Barat'),
('Kembangan', 'Jakarta Barat'),
('Palmerah', 'Jakarta Barat'),
('Grogol Petamburan', 'Jakarta Barat'),
('Tambora', 'Jakarta Barat'),
('Taman Sari', 'Jakarta Barat'),
('Cengkareng', 'Jakarta Barat'),
('Kalideres', 'Jakarta Barat'),
('Matraman', 'Jakarta Timur'),
('Jatinegara', 'Jakarta Timur'),
('Duren Sawit', 'Jakarta Timur'),
('Kramat Jati', 'Jakarta Timur'),
('Makasar', 'Jakarta Timur'),
('Pasar Rebo', 'Jakarta Timur'),
('Ciracas', 'Jakarta Timur'),
('Cipayung', 'Jakarta Timur'),
('Cakung', 'Jakarta Timur'),
('Pulo Gadung', 'Jakarta Timur'),
('Tanjung Priok', 'Jakarta Utara'),
('Kelapa Gading', 'Jakarta Utara'),
('Koja', 'Jakarta Utara'),
('Pademangan', 'Jakarta Utara'),
('Penjaringan', 'Jakarta Utara'),
('Cilincing', 'Jakarta Utara');

-- ------------------------------------------------------------------------------
-- 5. SEED DATA AWAL: Sampel Landmark / Simpul Geospasial Utama
-- ------------------------------------------------------------------------------
INSERT INTO `amenities` (`district_id`, `name`, `category`, `latitude`, `longitude`) VALUES
(1, 'Stasiun Tebet', 'krl', -6.22650000, 106.85820000),
(2, 'Stasiun MRT Blok M BCA', 'mrt', -6.24430000, 106.79790000),
(2, 'Stasiun MRT ASEAN', 'mrt', -6.23890000, 106.79970000),
(11, 'Stasiun MRT Bundaran HI', 'mrt', -6.19250000, 106.82280000),
(1, 'Gerbang Tol Tebet 1', 'toll', -6.23960000, 106.84510000),
(29, 'Bandara Internasional Halim Perdanakusuma', 'airport', -6.26570000, 106.89060000),
(25, 'Bandara Internasional Soekarno-Hatta', 'airport', -6.12750000, 106.65370000);
