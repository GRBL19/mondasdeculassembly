# Sistem Informasi Monitoring Downtime Mesin Injection Molding Husky 7
**PT Uniplastindo Interbuana - Plant Cikarang**  
*Kelompok Capstone: Decul Assembly (Teknik Industri - Telkom University 2026)*

Backend REST API untuk pemantauan downtime, alur penanganan gangguan, standardisasi Autonomous Maintenance (AM), penjadwalan Preventive Maintenance (PM), dan efisiensi produksi berbasis Node.js (Express.js) dan Prisma ORM (PostgreSQL/MySQL).

---

## 👥 5 Peran Pengguna (RBAC Terkunci)
Sesuai rancangan pada Bab III, sistem mengunci satu akun pada tepat satu peran (tanpa opsi perpindahan role setelah login) untuk mencegah konflik kepentingan:

| Peran | Username Default | Password | Wewenang Utama |
|---|---|---|---|
| **Operator** | `operator1` | `password123` | Pencatatan downtime, pemeriksaan awal sensor & AM, eskalasi gangguan, verifikasi akhir & tutup gangguan |
| **Teknisi** | `teknisi1` | `password123` | Terima eskalasi, perbaikan mesin/mold sensor, catat tindakan perbaikan, realisasi PM |
| **SPV Produksi** | `spv1` | `password123` | Monitoring kinerja OEE, filter riwayat, validasi penandaan data tidak wajar/anomali, koreksi data |
| **QA** | `qa1` | `password123` | Monitoring kualitas produk, penarikan laporan riwayat downtime & ekspor data |
| **Admin Sistem** | `admin` | `password123` | Kelola akun, penugasan peran, master data mesin/varian/alarm, impor data historis |

---

## 🗄️ Entitas Basis Data
1. **roles**: Master 5 peran.
2. **users**: Akun pengguna terotentikasi bcrypt + JWT.
3. **mesin**: Data mesin Injection Molding (Husky 7).
4. **varian**: 9 varian PET Preform dengan standar output per jam untuk kalkulasi efisiensi OEE.
5. **kategori_dt**: Klasifikasi downtime (*Planned* & *Unplanned*).
6. **alarm**: Master kode alarm & panduan penanganan awal (misal: *Alarm Mold Sensor Not Clear* - 27% downtime).
7. **downtime**: Transaksi downtime mesin, durasi otomatis (`selesai - mulai`), deteksi anomali.
8. **penanganan**: Alur status penanganan gangguan:
   `Dilaporkan` ➔ `Pemeriksaan Awal` ➔ `Dieskalasi` ➔ `Perbaikan` ➔ `Verifikasi` ➔ `Ditutup`
9. **notifikasi**: Sistem broadcast notifikasi eskalasi gangguan dan permintaan verifikasi.
10. **checklist_am & item_am**: Autonomous Maintenance harian pemeriksaan sensor (Kebersihan, Posisi/Setting, Kabel/Konektor).
11. **jadwal_pm & realisasi_pm**: Preventive Maintenance berkala komponen sensor dan mesin.
12. **produksi_harian**: Data harian availability, output OK, dan target output.
13. **log_aktivitas**: Audit trail pencatatan perubahan data (siapa, kapan, nilai lama, nilai baru).

---

## 🚀 Panduan Instalasi & Menjalankan Backend

### 1. Prasyarat
- Node.js v18+ atau v20+
- Database PostgreSQL atau MySQL

### 2. Konfigurasi Lingkungan (`.env`)
Salin file `.env.example` menjadi `.env` dan sesuaikan koneksi database Anda:
```env
PORT=5000
NODE_ENV=development
DATABASE_URL="postgresql://postgres:password@localhost:5432/monitoring_husky7?schema=public"
JWT_SECRET="husky7_super_secret_jwt_key_uniplastindo_2026"
JWT_EXPIRES_IN="8h"
```
*(Catatan: Jika memakai MySQL, ubah protokol `postgresql://` menjadi `mysql://` dan sesuaikan `provider = "mysql"` pada `prisma/schema.prisma`)*

### 3. Migrasi & Seeding Basis Data
Jalankan migrasi Prisma dan seed master data:
```bash
# Generate Prisma Client
npm run prisma:generate

# Jalankan migrasi basis data
npx prisma db push
# atau jika ingin migration file:
npm run prisma:migrate

# Jalankan seeding data awal (Roles, Users, Mesin, 9 Varian, Kategori, Alarm Mold)
npm run seed
```

*Atau Anda juga dapat mengeksekusi langsung skrip DDL SQL murni yang telah disediakan pada file `ddl.sql`.*

### 4. Menjalankan Server
```bash
# Mode development (auto-reload)
npm run dev

# Mode produksi
npm start
```
Server akan aktif di `http://localhost:5000`.

---

## 📡 Daftar Endpoint REST API Utama

### 1. Autentikasi
- `POST /api/auth/login` : Login user (mengembalikan token JWT yang mengunci 1 peran pengguna).
- `GET /api/auth/me` : Cek profil dan hak akses akun saat ini.

### 2. Modul Downtime
- `GET /api/downtime` : Ambil seluruh data downtime dengan filter query:
  - `?mesin_id=1&varian_id=2&kategori_id=5&alarm_id=1&status_data=Valid&start_date=2026-01-01&end_date=2026-07-31`
- `GET /api/downtime/:id` : Detail downtime, menyertakan panduan awal alarm dan riwayat penanganan.
- `POST /api/downtime` : Catat downtime baru (*Operator & Admin*). Otomatis menghitung durasi, memvalidasi waktu, dan menginisiasi status penanganan *Dilaporkan*.
- `PUT /api/downtime/:id` : Update downtime (*Operator* saat mesin jalan, *SPV Produksi* untuk koreksi).
- `DELETE /api/downtime/:id` : Hapus catatan anomali (*SPV Produksi & Admin*).

### 3. Modul Penanganan Gangguan (Alur BPMN To-Be)
- `GET /api/penanganan/:downtime_id` : Detail status penanganan gangguan.
- `POST /api/penanganan/:downtime_id/pemeriksaan-awal` : Operator mulai pemeriksaan awal.
- `POST /api/penanganan/:downtime_id/eskalasi` : Operator eskalasi ke Teknisi Maintenance (otomatis broadcast notifikasi).
- `POST /api/penanganan/:downtime_id/mulai-perbaikan` : Teknisi mengambil gangguan dan mulai perbaikan.
- `POST /api/penanganan/:downtime_id/selesai-perbaikan` : Teknisi mencatat tindakan dan meminta verifikasi operator.
- `POST /api/penanganan/:downtime_id/verifikasi-tutup` : Operator memverifikasi mesin pulih dan menutup downtime secara final (menghitung total durasi).

### 4. Modul Master Data
- `GET /api/master/mesin` : Master mesin.
- `GET /api/master/varian` : 9 Varian PET Preform & std output/jam.
- `GET /api/master/kategori` : Kategori planned & unplanned.
- `GET /api/master/alarm` : Master alarm & SOP panduan awal operator.
- `GET /api/master/notifikasi` : Notifikasi gangguan untuk user login.
- `PUT /api/master/notifikasi/:id/read` : Menandai notifikasi telah dibaca.

