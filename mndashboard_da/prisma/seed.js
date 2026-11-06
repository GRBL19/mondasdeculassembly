const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function main() {
  console.log('--- Memulai Seeding Master Data Husky 7 ---');

  // 1. Roles (5 Peran)
  const roles = [
    { nama_role: 'Operator' },
    { nama_role: 'Teknisi' },
    { nama_role: 'SPV Produksi' },
    { nama_role: 'QA' },
    { nama_role: 'Admin Sistem' }
  ];

  for (const r of roles) {
    await prisma.role.upsert({
      where: { nama_role: r.nama_role },
      update: {},
      create: r
    });
  }
  console.log('✓ 5 Roles berhasil di-seed');

  // Fetch roles
  const roleMap = {};
  const allRoles = await prisma.role.findMany();
  allRoles.forEach(r => { roleMap[r.nama_role] = r.id; });

  // 2. Default Users (1 akun terkunci pada 1 role)
  const defaultPassword = await bcrypt.hash('password123', 10);
  const users = [
    { username: 'operator1', nama: 'Operator Husky 7', role_id: roleMap['Operator'] },
    { username: 'teknisi1', nama: 'Teknisi Maintenance', role_id: roleMap['Teknisi'] },
    { username: 'spv1', nama: 'SPV Produksi Plant', role_id: roleMap['SPV Produksi'] },
    { username: 'qa1', nama: 'Quality Assurance Inspector', role_id: roleMap['QA'] },
    { username: 'admin', nama: 'Administrator Sistem', role_id: roleMap['Admin Sistem'] }
  ];

  for (const u of users) {
    await prisma.user.upsert({
      where: { username: u.username },
      update: {},
      create: {
        ...u,
        password_hash: defaultPassword,
        aktif: true
      }
    });
  }
  console.log('✓ Akun pengguna awal berhasil di-seed (Password default: password123)');

  // 3. Mesin
  const mesin = await prisma.mesin.upsert({
    where: { kode_mesin: 'HSK-07' },
    update: {},
    create: {
      kode_mesin: 'HSK-07',
      nama_mesin: 'Injection Molding Husky 7'
    }
  });
  console.log('✓ Mesin Husky 7 berhasil di-seed');

  // 4. 9 Varian PET Preform (Berdasarkan Tabel 1.1 Laporan OEE)
  const varians = [
    { nama_varian: '17.0 GR Clear', std_output_per_jam: 3200 },
    { nama_varian: '12.5 GR HY/HPP Clear', std_output_per_jam: 3600 },
    { nama_varian: '9.12 GR SIPA Blue Aqua', std_output_per_jam: 4000 },
    { nama_varian: '9.12 GR SIPA Clear', std_output_per_jam: 4000 },
    { nama_varian: '24.8 GR Hypet Blue AWI', std_output_per_jam: 2800 },
    { nama_varian: '24.8 GR Hypet Clear', std_output_per_jam: 2800 },
    { nama_varian: '14 GR Hypet (UI-)', std_output_per_jam: 3400 },
    { nama_varian: '24.8 GR Hypet Blue Aqua', std_output_per_jam: 2800 },
    { nama_varian: '14.5 GR', std_output_per_jam: 3400 }
  ];

  for (const v of varians) {
    await prisma.varian.upsert({
      where: { nama_varian: v.nama_varian },
      update: { std_output_per_jam: v.std_output_per_jam },
      create: v
    });
  }
  console.log('✓ 9 Varian PET Preform berhasil di-seed');

  // 5. Kategori Downtime
  const kategoriList = [
    { tipe: 'Planned', kelompok: 'Change Mold', nama: 'Ganti Cetakan (Change Mold)' },
    { tipe: 'Planned', kelompok: 'Maintenance', nama: 'Preventive Maintenance Terjadwal' },
    { tipe: 'Planned', kelompok: 'Change Color', nama: 'Pembersihan & Ganti Warna' },
    { tipe: 'Planned', kelompok: 'Force Majeure', nama: 'Pemadaman Listrik Terencana / PLN' },
    { tipe: 'Unplanned', kelompok: 'Mold', nama: 'Gangguan Sensor Mold / Ejector' },
    { tipe: 'Unplanned', kelompok: 'M/C', nama: 'Kerusakan Mekanikal / Hidrolik Mesin' },
    { tipe: 'Unplanned', kelompok: 'Process', nama: 'Ketidakstabilan Suhu & Tekanan Injeksi' },
    { tipe: 'Unplanned', kelompok: 'Utility', nama: 'Gangguan Chiller / Kompresor Angin' },
    { tipe: 'Unplanned', kelompok: 'Material', nama: 'Material Macet / Dehumidifying Dryer Problem' }
  ];

  for (const k of kategoriList) {
    const existing = await prisma.kategoriDT.findFirst({
      where: { nama: k.nama }
    });
    if (!existing) {
      await prisma.kategoriDT.create({ data: k });
    }
  }
  console.log('✓ Kategori Downtime (Planned & Unplanned) berhasil di-seed');

  // 6. Alarm (Khususnya Alarm Mold Sensor Not Clear - 27% Gangguan)
  const alarms = [
    {
      kode_alarm: 'ALM-MOLD-001',
      nama_alarm: 'Alarm Mold Sensor Not Clear',
      panduan_awal: `PANDUAN PENANGANAN AWAL OPERATOR:
1. Pastikan tombol Emergency/Stop dalam posisi aman sesuai SOP K3.
2. Buka safety door dan periksa area sensor mold part detection.
3. Bersihkan permukaan optik/sensor dari debu plastik, serpihan PET, atau cipratan minyak/pelumas menggunakan kain microfiber kering.
4. Periksa posisi bracket & alignment sensor (pastikan tidak kendur atau bergeser setelah penyetelan).
5. Periksa fisik konektor dan kabel sensor (pastikan terpasang kencang dan tidak terjepit mold).
6. Tutup kembali safety door dan lakukan Reset Alarm pada HMI Husky 7.
7. Jika alarm tetap berbunyi setelah > 15 menit atau langkah di atas tidak berhasil, segera lakukan ESKALASI ke Teknisi Maintenance.`
    },
    {
      kode_alarm: 'ALM-HYD-002',
      nama_alarm: 'Hydraulic Oil Temperature High',
      panduan_awal: 'Periksa sirkulasi pendingin chiller hidrolik dan level oli pada tangki Husky 7. Jika di atas 55°C, eskalasi ke Teknisi.'
    },
    {
      kode_alarm: 'ALM-ROBOT-003',
      nama_alarm: 'Take-out Robot Position Error',
      panduan_awal: 'Periksa sensor posisi home robot penarik preform. Bersihkan sensor kedekatan (proximity) dan lakukan manual jog ke posisi home.'
    }
  ];

  for (const a of alarms) {
    await prisma.alarm.upsert({
      where: { kode_alarm: a.kode_alarm },
      update: { panduan_awal: a.panduan_awal },
      create: a
    });
  }
  console.log('✓ Master Alarm & Panduan Awal berhasil di-seed');
  console.log('--- Seeding Selesai Sukses ---');
}

main()
  .catch((e) => {
    console.error('Error saat seeding:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

