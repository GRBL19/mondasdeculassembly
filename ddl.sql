-- =============================================================================
-- DDL SKEMA BASIS DATA SISTEM INFORMASI MONITORING DOWNTIME MESIN HUSKY 7
-- PT UNIPLASTINDO INTERBUANA - PLANT CIKARANG
-- Standar: ISO 22400-2 (KPI Manufaktur) & ISO/IEC 25010 (Software Quality)
-- Dialek: PostgreSQL (Dapat disesuaikan dengan mudah untuk MySQL 8.0+)
-- =============================================================================

-- 1. ENUM / TYPE DEFINITIONS (Opsional untuk Postgres)
CREATE TABLE IF NOT EXISTS roles (
    id SERIAL PRIMARY KEY,
    nama_role VARCHAR(50) NOT NULL UNIQUE
);

CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    role_id INT NOT NULL REFERENCES roles(id) ON DELETE RESTRICT,
    nama VARCHAR(100) NOT NULL,
    username VARCHAR(50) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    aktif BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 2. MASTER DATA
CREATE TABLE IF NOT EXISTS mesin (
    id SERIAL PRIMARY KEY,
    kode_mesin VARCHAR(50) NOT NULL UNIQUE,
    nama_mesin VARCHAR(100) NOT NULL
);

CREATE TABLE IF NOT EXISTS varian (
    id SERIAL PRIMARY KEY,
    nama_varian VARCHAR(100) NOT NULL UNIQUE,
    std_output_per_jam NUMERIC(10, 2) NOT NULL
);

CREATE TABLE IF NOT EXISTS kategori_dt (
    id SERIAL PRIMARY KEY,
    tipe VARCHAR(20) NOT NULL CHECK (tipe IN ('Planned', 'Unplanned')),
    kelompok VARCHAR(50) NOT NULL,
    nama VARCHAR(100) NOT NULL
);

CREATE TABLE IF NOT EXISTS alarm (
    id SERIAL PRIMARY KEY,
    kode_alarm VARCHAR(50) NOT NULL UNIQUE,
    nama_alarm VARCHAR(150) NOT NULL,
    panduan_awal TEXT NOT NULL
);

-- 3. TRANSAKSI UTAMA: DOWNTIME & PENANGANAN
CREATE TABLE IF NOT EXISTS downtime (
    id SERIAL PRIMARY KEY,
    mesin_id INT NOT NULL REFERENCES mesin(id) ON DELETE RESTRICT,
    varian_id INT REFERENCES varian(id) ON DELETE SET NULL,
    kategori_id INT NOT NULL REFERENCES kategori_dt(id) ON DELETE RESTRICT,
    alarm_id INT REFERENCES alarm(id) ON DELETE SET NULL,
    pencatat_id INT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    waktu_mulai TIMESTAMP NOT NULL,
    waktu_selesai TIMESTAMP,
    durasi_menit INT,
    penyebab TEXT,
    status_data VARCHAR(30) DEFAULT 'Valid' CHECK (status_data IN ('Valid', 'Anomali', 'Perlu Validasi SPV')),
    sumber VARCHAR(30) DEFAULT 'Manual' CHECK (sumber IN ('Manual', 'Historis')),
    catatan_anomali TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS penanganan (
    id SERIAL PRIMARY KEY,
    downtime_id INT NOT NULL UNIQUE REFERENCES downtime(id) ON DELETE CASCADE,
    teknisi_id INT REFERENCES users(id) ON DELETE SET NULL,
    status VARCHAR(50) DEFAULT 'Dilaporkan' CHECK (status IN (
        'Dilaporkan', 
        'Pemeriksaan Awal', 
        'Dieskalasi', 
        'Perbaikan', 
        'Verifikasi', 
        'Ditutup'
    )),
    waktu_eskalasi TIMESTAMP,
    waktu_perbaikan_mulai TIMESTAMP,
    waktu_perbaikan_selesai TIMESTAMP,
    waktu_verifikasi TIMESTAMP,
    waktu_ditutup TIMESTAMP,
    tindakan TEXT,
    catatan_operator TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS notifikasi (
    id SERIAL PRIMARY KEY,
    downtime_id INT REFERENCES downtime(id) ON DELETE CASCADE,
    penerima_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    pesan VARCHAR(255) NOT NULL,
    waktu_kirim TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    dibaca BOOLEAN DEFAULT FALSE
);

-- 4. AUTONOMOUS MAINTENANCE (AM)
CREATE TABLE IF NOT EXISTS master_item_am (
    id SERIAL PRIMARY KEY,
    butir VARCHAR(100) NOT NULL UNIQUE,
    deskripsi VARCHAR(255),
    aktif BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS checklist_am (
    id SERIAL PRIMARY KEY,
    mesin_id INT NOT NULL REFERENCES mesin(id) ON DELETE RESTRICT,
    operator_id INT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    waktu TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    jenis VARCHAR(50) NOT NULL,
    status VARCHAR(30) DEFAULT 'OK',
    catatan TEXT
);

CREATE TABLE IF NOT EXISTS item_am (
    id SERIAL PRIMARY KEY,
    checklist_id INT NOT NULL REFERENCES checklist_am(id) ON DELETE CASCADE,
    butir VARCHAR(100) NOT NULL,
    hasil VARCHAR(20) NOT NULL CHECK (hasil IN ('OK', 'NOK')),
    catatan VARCHAR(255)
);

-- 5. PREVENTIVE MAINTENANCE (PM)
CREATE TABLE IF NOT EXISTS jadwal_pm (
    id SERIAL PRIMARY KEY,
    mesin_id INT NOT NULL REFERENCES mesin(id) ON DELETE RESTRICT,
    komponen VARCHAR(100) NOT NULL,
    interval_hari INT NOT NULL,
    tanggal_rencana DATE NOT NULL,
    status VARCHAR(30) DEFAULT 'Terjadwal'
);

CREATE TABLE IF NOT EXISTS realisasi_pm (
    id SERIAL PRIMARY KEY,
    jadwal_id INT NOT NULL REFERENCES jadwal_pm(id) ON DELETE CASCADE,
    teknisi_id INT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    tanggal_realisasi DATE NOT NULL,
    hasil VARCHAR(50) NOT NULL,
    tindak_lanjut TEXT
);

ALTER TABLE realisasi_pm
    ADD COLUMN IF NOT EXISTS komponen_diganti TEXT;

-- 6. PRODUKSI HARIAN & LOG AKTIVITAS (AUDIT TRAIL)
CREATE TABLE IF NOT EXISTS produksi_harian (
    id SERIAL PRIMARY KEY,
    mesin_id INT NOT NULL REFERENCES mesin(id) ON DELETE RESTRICT,
    varian_id INT NOT NULL REFERENCES varian(id) ON DELETE RESTRICT,
    tanggal DATE NOT NULL,
    availability_jam NUMERIC(6, 2) NOT NULL,
    output_ok INT NOT NULL,
    target_output INT NOT NULL
);

CREATE TABLE IF NOT EXISTS log_aktivitas (
    id SERIAL PRIMARY KEY,
    user_id INT REFERENCES users(id) ON DELETE SET NULL,
    entitas VARCHAR(50) NOT NULL,
    aksi VARCHAR(50) NOT NULL,
    nilai_lama TEXT,
    nilai_baru TEXT,
    keterangan VARCHAR(255),
    waktu TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- INDEXING OPTIMIZATION
CREATE INDEX IF NOT EXISTS idx_downtime_waktu ON downtime(waktu_mulai, waktu_selesai);
CREATE INDEX IF NOT EXISTS idx_downtime_mesin ON downtime(mesin_id);
CREATE INDEX IF NOT EXISTS idx_downtime_varian ON downtime(varian_id);
CREATE INDEX IF NOT EXISTS idx_penanganan_status ON penanganan(status);
CREATE INDEX IF NOT EXISTS idx_produksi_tanggal ON produksi_harian(tanggal);

