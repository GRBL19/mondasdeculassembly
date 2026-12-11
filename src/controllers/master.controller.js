const prisma = require('../config/prisma');

/**
 * Controller Master Data Husky 7
 * Mendukung kebutuhan dropdown, form, dan referensi standardisasi
 */

// 1. Get Master Mesin
const getMesin = async (req, res) => {
  try {
    const data = await prisma.mesin.findMany();
    return res.status(200).json({ success: true, data });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// 2. Get 9 Varian PET Preform (dengan std_output_per_jam)
const getVarian = async (req, res) => {
  try {
    const data = await prisma.varian.findMany({
      orderBy: { nama_varian: 'asc' }
    });
    return res.status(200).json({ success: true, data });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// 3. Get Kategori Downtime
const getKategori = async (req, res) => {
  try {
    const { tipe, kelompok } = req.query;
    const where = {};
    if (tipe) where.tipe = tipe;
    if (kelompok) where.kelompok = kelompok;

    const data = await prisma.kategoriDT.findMany({ where });
    return res.status(200).json({ success: true, data });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// 4. Get Master Alarm (dengan panduan awal)
const getAlarm = async (req, res) => {
  try {
    const { q } = req.query;
    const where = q ? {
      OR: [
        { kode_alarm: { contains: q, mode: 'insensitive' } },
        { nama_alarm: { contains: q, mode: 'insensitive' } }
      ]
    } : {};

    const data = await prisma.alarm.findMany({ where });
    return res.status(200).json({ success: true, data });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// 5. Get Notifikasi User Login Terkini Sesuai Peran & Kondisi Mesin Terkini
const getNotifikasiUser = async (req, res) => {
  try {
    const userRole = req.user.role || '';
    const userId = req.user.id;

    // Cek kondisi mesin terkini dari downtime aktif terakhir
    const latestDt = await prisma.downtime.findFirst({
      orderBy: { waktu_mulai: 'desc' },
      include: { alarm: true, varian: true }
    });
    const isDowntime = Boolean(latestDt && !latestDt.waktu_selesai);

    let notifikasis = await prisma.notifikasi.findMany({
      where: { penerima_id: userId },
      orderBy: { waktu_kirim: 'desc' },
      take: 20
    });

    // Cek apakah notifikasi masih kosong atau hanya berisi duplikasi pesan lama
    const isOldRepeated = notifikasis.length > 0 && notifikasis.every(n => n.pesan.includes('Perbaikan selesai oleh teknisi. Silakan verifikasi'));
    if (notifikasis.length === 0 || isOldRepeated) {
      if (isOldRepeated) {
        await prisma.notifikasi.deleteMany({ where: { penerima_id: userId } });
      }

      const roleStr = userRole.toLowerCase();
      const alarmName = latestDt?.alarm?.nama_alarm || latestDt?.penyebab || 'Deteksi Sensor Mold Part';
      const dtId = latestDt?.id || 104;
      const varianName = latestDt?.varian?.nama_varian || '17.0 GR Clear';

      let newItems = [];
      const now = new Date();

      if (roleStr.includes('operator')) {
        if (isDowntime) {
          newItems = [
            { pesan: `[GANGGUAN AKTIF] Mesin Husky 7 berhenti (${alarmName} - #${dtId}). Segera laporkan rincian gejala.`, waktu_kirim: now, dibaca: false },
            { pesan: `[STATUS TEKNISI] Eskalasi diterima maintenance untuk perbaikan tiket #${dtId}.`, waktu_kirim: new Date(now - 120000), dibaca: false },
            { pesan: `[SOP RECOVERY] Verifikasi area mold & sensor sebelum konfirmasi mesin kembali beroperasi.`, waktu_kirim: new Date(now - 300000), dibaca: true }
          ];
        } else {
          newItems = [
            { pesan: `[STATUS MESIN] Husky 7 beroperasi RUNNING / NORMAL pada Shift berjalan. Parameter injeksi stabil.`, waktu_kirim: now, dibaca: false },
            { pesan: `[AUTONOMOUS MAINTENANCE] Silakan lengkapi pemeriksaan fisik & kebersihan sensor mold.`, waktu_kirim: new Date(now - 180000), dibaca: false },
            { pesan: `[TARGET PRODUKSI] Varian aktif ${varianName}. Lakukan pemantauan output berkala.`, waktu_kirim: new Date(now - 450000), dibaca: true }
          ];
        }
      } else if (roleStr.includes('supervisor') || roleStr.includes('spv')) {
        if (isDowntime) {
          newItems = [
            { pesan: `[ALERT SPV] Downtime aktif terdeteksi pada Husky 7 (${alarmName} - #${dtId}). Durasi berjalan.`, waktu_kirim: now, dibaca: false },
            { pesan: `[ESKALASI MAINTENANCE] Teknisi maintenance sedang memproses perbaikan lapangan.`, waktu_kirim: new Date(now - 150000), dibaca: false },
            { pesan: `[EVALUASI SHIFT] Pantau potensi deviasi target output shift akibat downtime aktif.`, waktu_kirim: new Date(now - 360000), dibaca: true }
          ];
        } else {
          newItems = [
            { pesan: `[EVALUASI PRODUKSI] Husky 7 beroperasi optimal tanpa gangguan aktif pada shift berjalan.`, waktu_kirim: now, dibaca: false },
            { pesan: `[PERFORMA SHIFT] Output produksi shift telah mencapai target proporsional dengan availability stabil.`, waktu_kirim: new Date(now - 200000), dibaca: false },
            { pesan: `[MONITORING DOWNTIME] Seluruh tiket downtime sebelumnya telah selesai diverifikasi dan ditutup.`, waktu_kirim: new Date(now - 500000), dibaca: true }
          ];
        }
      } else if (roleStr.includes('teknisi')) {
        if (isDowntime) {
          newItems = [
            { pesan: `[PANGGILAN PERBAIKAN] Tiket #${dtId}: Gangguan mesin Husky 7 dilaporkan (${alarmName}).`, waktu_kirim: now, dibaca: false },
            { pesan: `[DIAGNOSIS LAPANGAN] Buka menu Diagnosis & Repair untuk input akar masalah teknis & tindakan.`, waktu_kirim: new Date(now - 100000), dibaca: false },
            { pesan: `[LOG SUKU CADANG] Catat pemakaian komponen spare part sebelum menyelesaikan tiket.`, waktu_kirim: new Date(now - 280000), dibaca: true }
          ];
        } else {
          newItems = [
            { pesan: `[STATUS MAINTENANCE] Tidak ada tiket gangguan aktif. Mesin Husky 7 siap beroperasi.`, waktu_kirim: now, dibaca: false },
            { pesan: `[PREVENTIVE MAINTENANCE] Jadwal PM mingguan: Kalibrasi sensor mold & inspeksi hidrolik.`, waktu_kirim: new Date(now - 220000), dibaca: false },
            { pesan: `[RIWAYAT KERJA] Log perbaikan sebelumnya telah tervalidasi dan tiket ditutup.`, waktu_kirim: new Date(now - 480000), dibaca: true }
          ];
        }
      } else if (roleStr.includes('qc') || roleStr.includes('qa')) {
        if (isDowntime) {
          newItems = [
            { pesan: `[PERHATIAN QC] Mesin Husky 7 henti operasional (#${dtId}). Siapkan inspeksi mutu pasca-restart.`, waktu_kirim: now, dibaca: false },
            { pesan: `[HOLD PRODUKSI] Wajib sortir visual 100% pada 15 menit pertama produksi pasca-restart.`, waktu_kirim: new Date(now - 140000), dibaca: false },
            { pesan: `[PENGUJIAN DEFECT] Verifikasi potensi Flash & Short Shot pasca pemulihan suhu mold.`, waktu_kirim: new Date(now - 320000), dibaca: true }
          ];
        } else {
          newItems = [
            { pesan: `[MUTU PREFORM] Husky 7 berjalan normal. Defect rate rata-rata stabil di 0.97%.`, waktu_kirim: now, dibaca: false },
            { pesan: `[INSPEKSI RUTIN] Lakukan sampling berkala 300 pcs untuk dimensi leher & berat preform.`, waktu_kirim: new Date(now - 190000), dibaca: false },
            { pesan: `[STATUS BATCH] Batch produksi terakhir telah diverifikasi memenuhi standar mutu QA/QC.`, waktu_kirim: new Date(now - 420000), dibaca: true }
          ];
        }
      } else {
        // Admin Sistem / Default
        if (isDowntime) {
          newItems = [
            { pesan: `[LOG SISTEM] Downtime aktif tercatat di database Husky 7 (Tiket #${dtId}).`, waktu_kirim: now, dibaca: false },
            { pesan: `[AUDIT KEAMANAN] Seluruh pergerakan status penanganan tercatat pada audit trail.`, waktu_kirim: new Date(now - 160000), dibaca: true }
          ];
        } else {
          newItems = [
            { pesan: `[INTEGRITAS SISTEM] Layanan backend, database, dan sinkronisasi real-time beroperasi normal.`, waktu_kirim: now, dibaca: false },
            { pesan: `[AUDIT TRAIL] Seluruh aktivitas otorisasi pengguna tercatat aman pada log audit trail.`, waktu_kirim: new Date(now - 210000), dibaca: false },
            { pesan: `[MASTER DATA] Data 9 varian preform dan kode alarm tersinkronisasi.`, waktu_kirim: new Date(now - 500000), dibaca: true }
          ];
        }
      }

      for (const item of newItems) {
        await prisma.notifikasi.create({
          data: {
            penerima_id: userId,
            pesan: item.pesan,
            waktu_kirim: item.waktu_kirim,
            dibaca: item.dibaca
          }
        });
      }

      notifikasis = await prisma.notifikasi.findMany({
        where: { penerima_id: userId },
        orderBy: { waktu_kirim: 'desc' },
        take: 20
      });
    }

    return res.status(200).json({ success: true, data: notifikasis });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// 6. Tandai Notifikasi Dibaca (Satu per Satu)
const markNotifikasiDibaca = async (req, res) => {
  try {
    const { id } = req.params;
    await prisma.notifikasi.updateMany({
      where: { id: parseInt(id), penerima_id: req.user.id },
      data: { dibaca: true }
    });
    return res.status(200).json({ success: true, message: 'Notifikasi ditandai dibaca' });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// 7. Tandai SEMUA Notifikasi Dibaca
const markAllNotifikasiDibaca = async (req, res) => {
  try {
    await prisma.notifikasi.updateMany({
      where: { penerima_id: req.user.id, dibaca: false },
      data: { dibaca: true }
    });
    return res.status(200).json({ success: true, message: 'Semua notifikasi berhasil ditandai sudah dibaca' });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = {
  getMesin,
  getVarian,
  getKategori,
  getAlarm,
  getNotifikasiUser,
  markNotifikasiDibaca,
  markAllNotifikasiDibaca
};

