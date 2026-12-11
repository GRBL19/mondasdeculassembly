const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function main() {
  console.log('--- Memulai Seeding Master Data Husky 7 ---');

  // 1. Four primary roles plus the SPV compatibility alias
  const roles = [
    { nama_role: 'Operator' },
    { nama_role: 'Teknisi' },
    { nama_role: 'Production Supervisor' },
    { nama_role: 'Admin Sistem' },
    { nama_role: 'SPV Produksi' }
  ];

  for (const r of roles) {
    await prisma.role.upsert({
      where: { nama_role: r.nama_role },
      update: {},
      create: r
    });
  }
  console.log('✓ 4 Roles Utama berhasil di-seed');

  // Fetch roles
  const roleMap = {};
  const allRoles = await prisma.role.findMany();
  allRoles.forEach(r => { roleMap[r.nama_role] = r.id; });

  // 2. Default Users (1 akun terkunci pada 1 role)
  const defaultPassword = await bcrypt.hash('Husky7#Decul2026', 10);
  const users = [
    { username: 'operator1', nama: 'Operator Husky 7', role_id: roleMap['Operator'] },
    { username: 'teknisi1', nama: 'Teknisi Maintenance', role_id: roleMap['Teknisi'] },
    { username: 'spv1', nama: 'Production Supervisor Husky 7', role_id: roleMap['Production Supervisor'] || roleMap['SPV Produksi'] },
    { username: 'admin', nama: 'Administrator Sistem', role_id: roleMap['Admin Sistem'] }
  ];

  for (const u of users) {
    await prisma.user.upsert({
      where: { username: u.username },
      update: {
        role_id: u.role_id,
        nama: u.nama,
        password_hash: defaultPassword
      },
      create: {
        ...u,
        password_hash: defaultPassword,
        aktif: true
      }
    });
  }
  console.log('✓ Akun pengguna awal berhasil di-seed (Password default: Husky7#Decul2026)');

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

  const amItems = [
    {
      butir: 'Kebersihan fisik sensor dari minyak/grease',
      deskripsi: 'Pastikan permukaan sensor bersih dari minyak, grease, dan kotoran.'
    },
    {
      butir: 'Kesejajaran/posisi sensor',
      deskripsi: 'Pastikan sensor sejajar dan tidak bergeser dari posisi kerja.'
    },
    {
      butir: 'Kondisi kabel & konektor sensor',
      deskripsi: 'Pastikan kabel tidak longgar/rusak dan konektor terpasang rapat.'
    }
  ];

  for (const item of amItems) {
    await prisma.masterItemAM.upsert({
      where: { butir: item.butir },
      update: { deskripsi: item.deskripsi, aktif: true },
      create: item
    });
  }
  console.log('✓ Master butir Autonomous Maintenance berhasil di-seed');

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

  // 6. Master Alarms & Gangguan Riil Husky 7 (Berdasarkan Pareto Mold & M/C HK 7)
  const alarms = [
    // --- GANGGUAN CETAKAN (MOLD) ---
    {
      kode_alarm: 'ALM-MOLD-001',
      nama_alarm: 'Alarm Mold Sensor Not Clear',
      panduan_awal: `PANDUAN PENANGANAN AWAL OPERATOR:
1. Pastikan tombol Emergency/Stop dalam posisi aman sesuai SOP K3.
2. Buka safety door dan periksa area sensor mold part detection.
3. Bersihkan permukaan optik/sensor dari debu plastik, serpihan PET, atau minyak menggunakan kain microfiber kering.
4. Periksa posisi bracket & alignment sensor (pastikan tidak kendur atau bergeser).
5. Periksa kabel dan konektor sensor (pastikan terpasang kencang).
6. Tutup kembali safety door dan lakukan Reset Alarm pada HMI Husky 7.
7. Jika alarm berulang > 15 menit, segera lakukan ESKALASI ke Teknisi Maintenance.`
    },
    {
      kode_alarm: 'ALM-MOLD-002',
      nama_alarm: 'Alarm Part Interference',
      panduan_awal: 'Periksa rongga cetakan (cavity) dan robot take-out. Pastikan seluruh preform telah keluar sempurna dan tidak ada serpihan plastik menghalangi penutupan mold.'
    },
    {
      kode_alarm: 'ALM-MOLD-003',
      nama_alarm: 'Alarm Coolpick Photo Eyes Not Blocked Stage 1',
      panduan_awal: 'Periksa sensor photo eyes stage 1 pada tabung coolpick. Bersihkan lensa sensor dari kabut uap oli atau serbuk resin, pastikan preform terhisap.'
    },
    {
      kode_alarm: 'ALM-MOLD-004',
      nama_alarm: 'Alarm Coolpick Photo Eyes Not Blocked Stage 2',
      panduan_awal: 'Periksa sensor photo eyes stage 2 coolpick. Pastikan tekanan vacuum robot stabil dan pipa hisap tidak tersumbat preform miring.'
    },
    {
      kode_alarm: 'ALM-MOLD-005',
      nama_alarm: 'Alarm Tooling Plate Photo Eyes Not Clear',
      panduan_awal: 'Periksa tooling plate take-out robot. Bersihkan area sensor optik dari serpihan preform dan reset alarm pada controller robot.'
    },
    {
      kode_alarm: 'ALM-MOLD-006',
      nama_alarm: 'Alignment Robot, Coolpick, Cavity',
      panduan_awal: 'Pemeriksaan posisi transfer center antara plat robot, tabung coolpick, dan cavity cetakan. Hubungi teknisi untuk fine-tuning teaching robot.'
    },
    {
      kode_alarm: 'ALM-MOLD-007',
      nama_alarm: 'Alarm Lost Clamp Tonnage',
      panduan_awal: 'Periksa tekanan hidrolik penguncian cetakan, switch clamp tonnage, dan indikator hidrolik mold clamp. Laporkan segera ke teknisi jika tekanan turun.'
    },
    {
      kode_alarm: 'ALM-MOLD-008',
      nama_alarm: 'Baut Stopper Ejector Patah',
      panduan_awal: 'Peringatan mekanikal: Ejector plate macet atau baut penahan patah. Matikan hidrolik mesin dan panggil teknisi segera untuk penggantian komponen mekanikal.'
    },
    {
      kode_alarm: 'ALM-MOLD-009',
      nama_alarm: 'Cleaning EOAT (End of Arm Tooling)',
      panduan_awal: 'Lakukan pembersihan berkala pada cup suction robot, pin penahan, dan blow tube EOAT dari akumulasi pelumas atau debu preform.'
    },
    {
      kode_alarm: 'ALM-MOLD-010',
      nama_alarm: 'Perbaikan Vacuum Robot',
      panduan_awal: 'Periksa selang vacuum pneumatik, fitting konektor cepat, dan filter udara vacuum robot. Pastikan tekanan hisap memenuhi standar minimal.'
    },

    // --- GANGGUAN MESIN (M/C) ---
    {
      kode_alarm: 'ALM-MC-001',
      nama_alarm: 'Perbaikan Konveyor Macet',
      panduan_awal: 'Periksa jalur pemindahan preform dari mesin ke konveyor. Bersihkan preform yang terjepit di antara belt atau transfer chute.'
    },
    {
      kode_alarm: 'ALM-MC-002',
      nama_alarm: 'Alignment Coolpick',
      panduan_awal: 'Penyetelan mekanis unit coolpick Husky 7. Dilakukan oleh teknisi maintenance untuk memastikan kerataan dan keselarasan rel pemandu transfer.'
    },
    {
      kode_alarm: 'ALM-MC-003',
      nama_alarm: 'Perbaikan Konveyor Luar Mesin',
      panduan_awal: 'Periksa motor konveyor keluar, gearbox, dan sensor penumpukan preform di area packaging.'
    },
    {
      kode_alarm: 'ALM-MC-004',
      nama_alarm: 'Perbaikan Rantai Konveyor',
      panduan_awal: 'Pemeriksaan tegangan rantai konveyor, pelumasan link rantai, dan penggantian sambungan rantai yang aus.'
    },
    {
      kode_alarm: 'ALM-MC-005',
      nama_alarm: 'Alarm Robot in Mold Area',
      panduan_awal: 'Interlock keselamatan: robot terdeteksi masih di area cetakan saat mold hendak menutup. Lakukan manual return robot ke home position.'
    },
    {
      kode_alarm: 'ALM-MC-006',
      nama_alarm: 'Alarm Dirty Oil Filter',
      panduan_awal: 'Indikasi filter oli hidrolik kotor atau tersumbat. Informasikan teknisi untuk pengecekan diferensial tekanan dan penggantian filter elemen.'
    },
    {
      kode_alarm: 'ALM-MC-007',
      nama_alarm: 'Alarm Tooling Plate Software / Travel',
      panduan_awal: 'Kesalahan batas langkah (stroke travel) atau parameter software servo tooling plate. Lakukan homing sequence ulang dari HMI.'
    },
    {
      kode_alarm: 'ALM-MC-008',
      nama_alarm: 'Alarm Tooling Plate Drive Fault',
      panduan_awal: 'Gangguan drive inverter tooling plate. Periksa kabel tenaga motor servo dan reset circuit breaker pada panel elektrik utama.'
    },
    {
      kode_alarm: 'ALM-MC-009',
      nama_alarm: 'Alarm DC Bus or Drive Power',
      panduan_awal: 'Penurunan tegangan DC bus power drive mesin. Periksa suplai daya PLN dan modul inverter utama Husky 7.'
    },
    {
      kode_alarm: 'ALM-MC-010',
      nama_alarm: 'Ganti Filter Oli Hidrolik',
      panduan_awal: 'Pekerjaan servis terjadwal penggantian cartridge filter oli sirkulasi hidrolik mesin Husky 7.'
    }
  ];

  for (const a of alarms) {
    await prisma.alarm.upsert({
      where: { kode_alarm: a.kode_alarm },
      update: { nama_alarm: a.nama_alarm, panduan_awal: a.panduan_awal },
      create: a
    });
  }
  console.log('✓ 20 Master Alarm Riil Husky 7 (Mold & M/C) berhasil di-seed');

  const jadwalPM = [
    { komponen: 'Kalibrasi sensor mold', interval_hari: 7, tanggal_rencana: '2026-11-10' },
    { komponen: 'Pengecekan photo eyes coolpick & tooling plate', interval_hari: 14, tanggal_rencana: '2026-11-14' },
    { komponen: 'Alignment robot/konveyor', interval_hari: 30, tanggal_rencana: '2026-11-20' }
  ];

  for (const jadwal of jadwalPM) {
    const existing = await prisma.jadwalPM.findFirst({
      where: { mesin_id: mesin.id, komponen: jadwal.komponen }
    });
    if (!existing) {
      await prisma.jadwalPM.create({
        data: {
          ...jadwal,
          mesin_id: mesin.id,
          tanggal_rencana: new Date(`${jadwal.tanggal_rencana}T00:00:00.000Z`)
        }
      });
    }
  }
  console.log('✓ Jadwal Preventive Maintenance berhasil di-seed');

  // 7. Seed Data Historis Downtime Riil HK 7 (Berdasarkan Kejadian Pareto)
  const operatorUser = await prisma.user.findUnique({ where: { username: 'operator1' } });
  const teknisiUser = await prisma.user.findUnique({ where: { username: 'teknisi1' } });
  const allVarians = await prisma.varian.findMany();
  const allKategoris = await prisma.kategoriDT.findMany();
  const allAlarms = await prisma.alarm.findMany();

  const getVarianId = (name) => allVarians.find(v => v.nama_varian.includes(name))?.id || allVarians[0]?.id;
  const getKatId = (kelompok) => allKategoris.find(k => k.kelompok === kelompok)?.id || allKategoris[0]?.id;
  const getAlarmId = (code) => allAlarms.find(a => a.kode_alarm === code)?.id || null;

  const countDT = await prisma.downtime.count();
  if (countDT < 10) {
    const historicalIncidents = [
      {
        varian_name: '14.5 GR',
        kelompok: 'Mold',
        alarm_code: 'ALM-MOLD-001',
        penyebab: '[Shift 1] Alarm Mold Sensor Not Clear - lensa sensor kotor tertutup serbuk resin',
        durasi_menit: 24,
        tindakan: 'Pembersihan kaca sensor optik dengan kain microfiber & alkohol IPA, alignment bracket sensor.',
        hours_ago: 8
      },
      {
        varian_name: '14.5 GR',
        kelompok: 'Mold',
        alarm_code: 'ALM-MOLD-002',
        penyebab: '[Shift 1] Alarm Part Interference - preform tertinggal di area cavity nomor 48',
        durasi_menit: 18,
        tindakan: 'Pengambilan manual preform terjepit, pengecekan pin ejector dan core pin mold.',
        hours_ago: 28
      },
      {
        varian_name: '24.8 GR Hypet Blue Aqua',
        kelompok: 'Mold',
        alarm_code: 'ALM-MOLD-003',
        penyebab: '[Shift 2] Alarm Coolpick Photo Eyes Not Blocked Stage 1 - sensor tidak mendeteksi preform terhisap',
        durasi_menit: 28,
        tindakan: 'Pembersihan sensor fotoelektrik tabung coolpick stage 1 dan pengujian siklus hisap vacuum robot.',
        hours_ago: 52
      },
      {
        varian_name: '14 GR Hypet (UI-)',
        kelompok: 'Mold',
        alarm_code: 'ALM-MOLD-005',
        penyebab: '[Shift 3] Alarm Tooling Plate Photo Eyes Not Clear - akumulasi minyak tipis di tooling plate',
        durasi_menit: 42,
        tindakan: 'Degreasing tooling plate, kalibrasi sensitivitas photo eye sensor.',
        hours_ago: 76
      },
      {
        varian_name: '24.8 GR Hypet Blue AWI',
        kelompok: 'M/C',
        alarm_code: 'ALM-MC-001',
        penyebab: '[Shift 1] Perbaikan Konveyor Macet - preform tersangkut di transfer belt keluar',
        durasi_menit: 15,
        tindakan: 'Clearing belt konveyor dan penyetelan celah pemandu preform.',
        hours_ago: 104
      },
      {
        varian_name: '9.12 GR SIPA Blue Aqua',
        kelompok: 'M/C',
        alarm_code: 'ALM-MC-004',
        penyebab: '[Shift 2] Perbaikan Rantai Konveyor - tegangan rantai kendor dan menimbulkan bunyi gesekan',
        durasi_menit: 65,
        tindakan: 'Penyetelan tensioner rantai konveyor serta pelumasan rantai penggerak.',
        hours_ago: 130
      },
      {
        varian_name: '14.5 GR',
        kelompok: 'Mold',
        alarm_code: 'ALM-MOLD-006',
        penyebab: '[Shift 2] Alignment Robot, Coolpick, Cavity - posisi transfer robot offset 1.2 mm',
        durasi_menit: 55,
        tindakan: 'Re-teaching koordinat transfer robot take-out terhadap cavity mold dan coolpick tube.',
        hours_ago: 160
      },
      {
        varian_name: '9.12 GR SIPA Blue Aqua',
        kelompok: 'M/C',
        alarm_code: 'ALM-MC-002',
        penyebab: '[Shift 1] Alignment Coolpick - ketidaksejajaran mekanis frame coolpick',
        durasi_menit: 180,
        tindakan: 'Penyetelan kerataan guide rail dan leveling unit coolpick oleh tim maintenance mekanik.',
        hours_ago: 220
      }
    ];

    for (const inc of historicalIncidents) {
      const waktuMulai = new Date(Date.now() - inc.hours_ago * 3600 * 1000);
      const waktuSelesai = new Date(waktuMulai.getTime() + inc.durasi_menit * 60 * 1000);

      const dt = await prisma.downtime.create({
        data: {
          mesin_id: mesin.id,
          varian_id: getVarianId(inc.varian_name),
          kategori_id: getKatId(inc.kelompok),
          alarm_id: getAlarmId(inc.alarm_code),
          pencatat_id: operatorUser.id,
          waktu_mulai: waktuMulai,
          waktu_selesai: waktuSelesai,
          durasi_menit: inc.durasi_menit,
          penyebab: inc.penyebab,
          status_data: 'Valid',
          sumber: 'Historis'
        }
      });

      await prisma.penanganan.create({
        data: {
          downtime_id: dt.id,
          teknisi_id: teknisiUser.id,
          status: 'Ditutup',
          waktu_eskalasi: waktuMulai,
          waktu_perbaikan_mulai: new Date(waktuMulai.getTime() + 5 * 60000),
          waktu_perbaikan_selesai: waktuSelesai,
          waktu_verifikasi: waktuSelesai,
          waktu_ditutup: waktuSelesai,
          tindakan: inc.tindakan,
          catatan_operator: 'Mesin telah kembali running normal.'
        }
      });
    }
    console.log('✓ 8 Rekor Historis Downtime Riil Husky 7 berhasil di-seed');
  }

  // 8. Seed Produksi Bulanan HK 7 (Januari - Juli 2026: Total 72,374,621 Pcs OK)
  const countProduksi = await prisma.produksiHarian.count();
  if (countProduksi === 0) {
    const monthlyOutputs = [
      { date: '2026-01-31', output_ok: 13357954, avail_jam: 540, target: 13000000 },
      { date: '2026-02-28', output_ok: 2966093, avail_jam: 210, target: 11000000 },
      { date: '2026-03-31', output_ok: 8401536, avail_jam: 480, target: 11500000 },
      { date: '2026-04-30', output_ok: 9909661, avail_jam: 510, target: 11800000 },
      { date: '2026-05-31', output_ok: 14802689, avail_jam: 590, target: 13500000 },
      { date: '2026-06-30', output_ok: 9885062, avail_jam: 520, target: 11900000 },
      { date: '2026-07-31', output_ok: 13051626, avail_jam: 560, target: 12198958 }
    ];

    for (const mo of monthlyOutputs) {
      await prisma.produksiHarian.create({
        data: {
          mesin_id: mesin.id,
          varian_id: getVarianId('14.5 GR'),
          tanggal: new Date(`${mo.date}T00:00:00.000Z`),
          availability_jam: mo.avail_jam,
          output_ok: mo.output_ok,
          target_output: mo.target
        }
      });
    }
    console.log('✓ Data Produksi Bulanan HK 7 (Jan - Jul 2026) berhasil di-seed');
  }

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

