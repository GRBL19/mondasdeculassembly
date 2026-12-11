# Sistem Informasi Monitoring Downtime Mesin Injection Molding Husky 7
**PT Uniplastindo Interbuana - Plant Cikarang**  
*Kelompok Capstone: Decul Assembly (Teknik Industri - Telkom University 2026)*

Backend REST API untuk pemantauan downtime, alur penanganan gangguan, standardisasi Autonomous Maintenance (AM), penjadwalan Preventive Maintenance (PM), dan efisiensi produksi berbasis Node.js (Express.js) dan Prisma ORM (PostgreSQL/MySQL).

---

## 👥 4 Peran Pengguna (RBAC Terkunci)
Sesuai rancangan pada Bab III, sistem mengunci satu akun pada tepat satu peran (tanpa opsi perpindahan role setelah login) untuk mencegah konflik kepentingan:

| Peran | Username Default | Password | Wewenang Utama |
|---|---|---|---|
| **Operator** | `operator1` | `Husky7#Decul2026` | Pelaporan downtime dan checklist AM |
| **Teknisi** | `teknisi1` | `Husky7#Decul2026` | Menangani laporan, memperbaiki mesin/mold sensor, mencatat tindakan perbaikan, realisasi PM |
| **SPV Produksi** | `spv1` | `Husky7#Decul2026` | Monitoring produksi, kepatuhan AM per shift, realisasi/jadwal PM, validasi data downtime |
| **Admin Sistem** | `admin` | `Husky7#Decul2026` | Kelola akun, master data, butir checklist AM, jadwal dan interval PM, audit sistem |

---

## 🗄️ Entitas Basis Data
1. **roles**: Master 4 peran utama (beserta alias SPV Produksi).
2. **users**: Akun pengguna terotentikasi bcrypt + JWT.
3. **mesin**: Data mesin Injection Molding (Husky 7).
4. **varian**: 9 varian PET Preform dengan standar output per jam untuk kalkulasi efisiensi OEE.
5. **kategori_dt**: Klasifikasi downtime (*Planned* & *Unplanned*).
6. **alarm**: Master kode alarm & panduan penanganan awal (misal: *Alarm Mold Sensor Not Clear* - 27% downtime).
7. **downtime**: Transaksi downtime mesin, durasi otomatis (`selesai - mulai`), deteksi anomali.
8. **penanganan**: Alur status tiket gangguan: `Dilaporkan` ➔ `Perbaikan` ➔ `Ditutup` oleh teknisi.
9. **notifikasi**: Sistem broadcast notifikasi eskalasi gangguan.
10. **master_item_am, checklist_am & item_am**: Katalog butir AM dan transaksi pemeriksaan sensor harian beserta hasil/catatan tiap item.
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
# Sinkronkan model skema (termasuk master_item_am dan kolom realisasi PM)
npx prisma db push

# Generate Prisma Client setelah skema tersinkron
npm run prisma:generate

# Jalankan seeding data awal (Roles, Users, Mesin, 9 Varian, Alarm, master butir AM, dan jadwal PM contoh)
npm run seed
```

Jika memakai workflow migration Prisma pada database development, gunakan `npm run prisma:migrate` sebagai pengganti `npx prisma db push` (bukan sesudahnya).

*Atau Anda juga dapat mengeksekusi langsung skrip DDL SQL murni yang telah disediakan pada file `ddl.sql`.*
Untuk database yang sudah dibuat dari versi `ddl.sql` sebelumnya, jalankan kembali file tersebut agar tabel master AM dan kolom realisasi PM terbaru ikut ditambahkan.

### 4. Menjalankan Server
```bash
# Mode development (auto-reload)
npm run dev

# Mode produksi
npm start
```
Server akan aktif di `const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';
const response = await fetch(`${API_URL}/api/data`);`.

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
- `PUT /api/downtime/:id` : Koreksi downtime (*SPV Produksi & Admin*).
- `DELETE /api/downtime/:id` : Hapus catatan anomali (*SPV Produksi & Admin*).

### 3. Modul Penanganan Gangguan (Alur BPMN To-Be)
- `GET /api/penanganan/:downtime_id` : Detail status penanganan gangguan.
- `POST /api/penanganan/:downtime_id/pemeriksaan-awal` : Tindakan admin khusus.
- `POST /api/penanganan/:downtime_id/eskalasi` : Tindakan admin khusus untuk eskalasi ke Teknisi Maintenance.
- `POST /api/penanganan/:downtime_id/mulai-perbaikan` : Teknisi mengambil gangguan dan mulai perbaikan.
- `POST /api/penanganan/:downtime_id/selesai-perbaikan` : Teknisi mencatat tindakan dan menutup tiket serta downtime.

### 4. Modul Master Data
- `GET /api/master/mesin` : Master mesin.
- `GET /api/master/varian` : 9 Varian PET Preform & std output/jam.
- `GET /api/master/kategori` : Kategori planned & unplanned.
- `GET /api/master/alarm` : Master alarm & SOP panduan awal operator.
- `GET /api/master/notifikasi` : Notifikasi gangguan untuk user login.
- `PUT /api/master/notifikasi/:id/read` : Menandai notifikasi telah dibaca.

### 5. Modul Autonomous & Preventive Maintenance
Semua endpoint memerlukan bearer token. Checklist AM hanya dapat dibuat Operator; realisasi PM hanya dapat dicatat Teknisi. Pengelolaan master item AM khusus Admin Sistem, sedangkan pembuatan jadwal PM dapat dilakukan Admin Sistem atau Teknisi.

- `GET /api/maintenance/am/checklist?tanggal=2026-11-13&shift=Shift%201&status=NOK` : Riwayat checklist AM; tanggal juga mendukung `tanggal_mulai` dan `tanggal_akhir`, status `OK` atau `NOK`.
- `POST /api/maintenance/am/checklist` : Simpan `{ "shift": "Shift 1", "items": [{ "item_id": 1, "hasil": "OK", "catatan": "" }] }`. Semua butir aktif wajib diisi; temuan NOK wajib memiliki catatan dan mengubah status checklist menjadi `Perlu Tindak Lanjut`.
- `GET /api/maintenance/am/compliance?startDate=2026-11-07&endDate=2026-11-13` : Compliance checklist per shift dan agregat, default tujuh hari terakhir.
- `GET /api/maintenance/am/items` : Ambil butir AM aktif. Admin dapat meminta semua item dengan `?all=true`.
- `POST /api/maintenance/am/items`, `PUT /api/maintenance/am/items/:id`, `DELETE /api/maintenance/am/items/:id` : CRUD katalog butir AM khusus Admin; DELETE menonaktifkan item agar riwayat tetap utuh.
- `GET /api/maintenance/pm/jadwal` : Daftar jadwal PM dengan status `Terjadwal`, `Mendekati Jatuh Tempo` (jatuh tempo dalam 7 hari), `Terlambat`, atau `Selesai`.
- `POST /api/maintenance/pm/jadwal` : Buat jadwal dengan `{ "komponen": "Kalibrasi sensor mold", "interval_hari": 7, "tanggal_rencana": "2026-11-20" }`.
- `PUT /api/maintenance/pm/jadwal/:id`, `DELETE /api/maintenance/pm/jadwal/:id` : Ubah atau hapus jadwal khusus Admin Sistem; jadwal yang sudah direalisasi tidak dapat dihapus.
- `POST /api/maintenance/pm/realisasi` : Teknisi mengirim `jadwal_id`, `tanggal_realisasi`, `hasil`, `tindak_lanjut`, dan `komponen_diganti`. Jadwal ditandai selesai dan jadwal berikutnya dibuat otomatis sesuai interval.

