const prisma = require('../config/prisma');
const { catatLogAktivitas } = require('../utils/auditLog');

/**
 * Controller Penanganan Gangguan Mesin Husky 7
 * Alur Status Baku (BPMN to-be):
 * [Dilaporkan] -> [Pemeriksaan Awal] -> [Dieskalasi] -> [Perbaikan] -> [Verifikasi] -> [Ditutup]
 * Aturan Ketat:
 * 1. Status hanya maju berurutan.
 * 2. Tiap perpindahan menyimpan timestamp dan aktor pelaku.
 * 3. Status "Ditutup" hanya sah setelah konfirmasi verifikasi pemulihan dari Operator.
 * 4. Penanganan awal > 15 menit otomatis ditandai untuk peringatan eskalasi.
 */

const STATUS_ORDER = [
  'Dilaporkan',
  'Pemeriksaan Awal',
  'Dieskalasi',
  'Perbaikan',
  'Verifikasi',
  'Ditutup'
];

// Helper validasi urutan status
const isValidStatusTransition = (currentStatus, targetStatus) => {
  const currentIndex = STATUS_ORDER.indexOf(currentStatus);
  const targetIndex = STATUS_ORDER.indexOf(targetStatus);

  // Khusus jika Operator berhasil mengatasi saat Pemeriksaan Awal tanpa teknisi:
  // Dapat langsung lompat ke Ditutup jika teratasi mandiri
  if (currentStatus === 'Pemeriksaan Awal' && targetStatus === 'Ditutup') {
    return true;
  }

  // Normalnya harus maju tepat 1 tingkat
  return targetIndex === currentIndex + 1;
};

// 1. Get Penanganan by Downtime ID
const getPenangananByDowntimeId = async (req, res) => {
  try {
    const { downtime_id } = req.params;

    const penanganan = await prisma.penanganan.findUnique({
      where: { downtime_id: parseInt(downtime_id) },
      include: {
        downtime: {
          include: {
            mesin: true,
            varian: true,
            alarm: true,
            pencatat: { select: { id: true, nama: true, username: true } }
          }
        },
        teknisi: { select: { id: true, nama: true, username: true } }
      }
    });

    if (!penanganan) {
      return res.status(404).json({
        success: false,
        message: 'Data penanganan untuk downtime ini tidak ditemukan'
      });
    }

    return res.status(200).json({
      success: true,
      data: penanganan
    });
  } catch (error) {
    console.error('Error get penanganan:', error);
    return res.status(500).json({
      success: false,
      message: 'Gagal mengambil data penanganan',
      error: error.message
    });
  }
};

// 2. Operator Memulai Pemeriksaan Awal
const mulaiPemeriksaanAwal = async (req, res) => {
  try {
    const { downtime_id } = req.params;
    const penanganan = await prisma.penanganan.findUnique({
      where: { downtime_id: parseInt(downtime_id) }
    });

    if (!penanganan) {
      return res.status(404).json({ success: false, message: 'Data penanganan tidak ditemukan' });
    }

    if (!isValidStatusTransition(penanganan.status, 'Pemeriksaan Awal')) {
      return res.status(400).json({
        success: false,
        message: `Transisi status tidak valid dari ${penanganan.status} ke Pemeriksaan Awal`
      });
    }

    const updated = await prisma.penanganan.update({
      where: { id: penanganan.id },
      data: {
        status: 'Pemeriksaan Awal',
        catatan_operator: req.body.catatan_operator || 'Operator memulai pemeriksaan awal & cek sensor'
      }
    });

    await catatLogAktivitas({
      userId: req.user.id,
      entitas: 'Penanganan',
      aksi: 'STATUS_PEMERIKSAAN_AWAL',
      nilaiLama: penanganan,
      nilaiBaru: updated,
      keterangan: `Operator memulai pemeriksaan awal gangguan #${downtime_id}`
    });

    return res.status(200).json({
      success: true,
      message: 'Status berhasil diperbarui ke Pemeriksaan Awal',
      data: updated
    });
  } catch (error) {
    console.error('Error mulai pemeriksaan awal:', error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

// 3. Operator Eskalasi Gangguan ke Teknisi Maintenance
const eskalasiKeTeknisi = async (req, res) => {
  try {
    const { downtime_id } = req.params;
    const { catatan_operator } = req.body;

    const penanganan = await prisma.penanganan.findUnique({
      where: { downtime_id: parseInt(downtime_id) },
      include: {
        downtime: {
          include: { alarm: true, mesin: true }
        }
      }
    });

    if (!penanganan) {
      return res.status(404).json({ success: false, message: 'Data penanganan tidak ditemukan' });
    }

    if (!isValidStatusTransition(penanganan.status, 'Dieskalasi')) {
      return res.status(400).json({
        success: false,
        message: `Transisi status tidak valid dari '${penanganan.status}' ke 'Dieskalasi'`
      });
    }

    const waktuEskalasi = new Date();

    const result = await prisma.$transaction(async (tx) => {
      // 1. Update status penanganan
      const updatedPenanganan = await tx.penanganan.update({
        where: { id: penanganan.id },
        data: {
          status: 'Dieskalasi',
          waktu_eskalasi: waktuEskalasi,
          catatan_operator: catatan_operator || 'Pemeriksaan awal tidak berhasil mengatasi gangguan. Dieskalasi ke Teknisi.'
        }
      });

      // 2. Broadcast notifikasi ke seluruh Teknisi Maintenance yang aktif
      const teknisis = await tx.user.findMany({
        where: {
          role: { nama_role: 'Teknisi' },
          aktif: true
        }
      });

      const pesanNotif = `[ESKALASI GANGGUAN] Mesin ${penanganan.downtime.mesin.nama_mesin} mengalami downtime (${penanganan.downtime.alarm ? penanganan.downtime.alarm.nama_alarm : 'Gangguan Mesin'}). Butuh perbaikan segera!`;

      for (const t of teknisis) {
        await tx.notifikasi.create({
          data: {
            downtime_id: penanganan.downtime_id,
            penerima_id: t.id,
            pesan: pesanNotif,
            waktu_kirim: waktuEskalasi
          }
        });
      }

      return updatedPenanganan;
    });

    await catatLogAktivitas({
      userId: req.user.id,
      entitas: 'Penanganan',
      aksi: 'ESKALASI_TEKNISI',
      nilaiLama: penanganan,
      nilaiBaru: result,
      keterangan: `Eskalasi gangguan #${downtime_id} ke Teknisi Maintenance`
    });

    return res.status(200).json({
      success: true,
      message: 'Gangguan berhasil dieskalasi ke Teknisi Maintenance & notifikasi telah dikirim',
      data: result
    });
  } catch (error) {
    console.error('Error eskalasi:', error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

// 4. Teknisi Mengambil & Memulai Perbaikan
const mulaiPerbaikan = async (req, res) => {
  try {
    const { downtime_id } = req.params;
    const penanganan = await prisma.penanganan.findUnique({
      where: { downtime_id: parseInt(downtime_id) }
    });

    if (!penanganan) {
      return res.status(404).json({ success: false, message: 'Data penanganan tidak ditemukan' });
    }

    if (!isValidStatusTransition(penanganan.status, 'Perbaikan')) {
      return res.status(400).json({
        success: false,
        message: `Transisi status tidak valid dari '${penanganan.status}' ke 'Perbaikan'`
      });
    }

    const updated = await prisma.penanganan.update({
      where: { id: penanganan.id },
      data: {
        status: 'Perbaikan',
        teknisi_id: req.user.id,
        waktu_perbaikan_mulai: new Date()
      },
      include: {
        teknisi: { select: { id: true, nama: true } }
      }
    });

    await catatLogAktivitas({
      userId: req.user.id,
      entitas: 'Penanganan',
      aksi: 'MULAI_PERBAIKAN',
      nilaiLama: penanganan,
      nilaiBaru: updated,
      keterangan: `Teknisi ${req.user.nama} mulai perbaikan downtime #${downtime_id}`
    });

    return res.status(200).json({
      success: true,
      message: 'Perbaikan dimulai oleh teknisi',
      data: updated
    });
  } catch (error) {
    console.error('Error mulai perbaikan:', error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

// 5. Teknisi Selesai Perbaikan -> Minta Verifikasi Operator
const selesaikanPerbaikan = async (req, res) => {
  try {
    const { downtime_id } = req.params;
    const { tindakan } = req.body;

    if (!tindakan) {
      return res.status(400).json({
        success: false,
        message: 'Tindakan perbaikan yang dilakukan teknisi wajib dicatat'
      });
    }

    const penanganan = await prisma.penanganan.findUnique({
      where: { downtime_id: parseInt(downtime_id) },
      include: { downtime: true }
    });

    if (!penanganan) {
      return res.status(404).json({ success: false, message: 'Data penanganan tidak ditemukan' });
    }

    if (!isValidStatusTransition(penanganan.status, 'Verifikasi')) {
      return res.status(400).json({
        success: false,
        message: `Transisi status tidak valid dari '${penanganan.status}' ke 'Verifikasi'`
      });
    }

    const waktuSelesaiPerbaikan = new Date();

    const updated = await prisma.$transaction(async (tx) => {
      const p = await tx.penanganan.update({
        where: { id: penanganan.id },
        data: {
          status: 'Verifikasi',
          waktu_perbaikan_selesai: waktuSelesaiPerbaikan,
          tindakan
        }
      });

      // Beri notifikasi ke Operator pencatat downtime untuk verifikasi mesin
      await tx.notifikasi.create({
        data: {
          downtime_id: penanganan.downtime_id,
          penerima_id: penanganan.downtime.pencatat_id,
          pesan: `Perbaikan selesai oleh teknisi. Silakan verifikasi dan konfirmasi mesin pulih untuk menutup downtime #${penanganan.downtime_id}`,
          waktu_kirim: waktuSelesaiPerbaikan
        }
      });

      return p;
    });

    await catatLogAktivitas({
      userId: req.user.id,
      entitas: 'Penanganan',
      aksi: 'SELESAI_PERBAIKAN',
      nilaiLama: penanganan,
      nilaiBaru: updated,
      keterangan: `Teknisi menyelesaikan perbaikan, menunggu verifikasi operator`
    });

    return res.status(200).json({
      success: true,
      message: 'Perbaikan selesai dicatat. Menunggu verifikasi pemulihan oleh operator',
      data: updated
    });
  } catch (error) {
    console.error('Error selesaikan perbaikan:', error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

// 6. Operator Melakukan Verifikasi & Menutup Gangguan (Konfirmasi Mesin Pulih)
const verifikasiDanTutup = async (req, res) => {
  try {
    const { downtime_id } = req.params;
    const { status_verifikasi = 'OK', catatan } = req.body; // 'OK' atau 'Belum Pulih'

    const penanganan = await prisma.penanganan.findUnique({
      where: { downtime_id: parseInt(downtime_id) },
      include: { downtime: true }
    });

    if (!penanganan) {
      return res.status(404).json({ success: false, message: 'Data penanganan tidak ditemukan' });
    }

    // Hanya boleh ditutup jika saat ini status 'Verifikasi' atau 'Pemeriksaan Awal' (jika selesai mandiri)
    if (!['Verifikasi', 'Pemeriksaan Awal'].includes(penanganan.status)) {
      return res.status(400).json({
        success: false,
        message: `Downtime tidak dapat ditutup dari status '${penanganan.status}'. Harus melalui verifikasi operator.`
      });
    }

    // Jika operator menyatakan mesin belum pulih saat dicek
    if (status_verifikasi !== 'OK') {
      const rollback = await prisma.penanganan.update({
        where: { id: penanganan.id },
        data: {
          status: 'Perbaikan',
          catatan_operator: `Verifikasi gagal: ${catatan || 'Mesin belum bekerja normal, perbaikan perlu dilanjutkan'}`
        }
      });
      return res.status(200).json({
        success: true,
        message: 'Mesin dilaporkan belum pulih. Status dikembalikan ke Perbaikan untuk ditindaklanjuti teknisi.',
        data: rollback
      });
    }

    const waktuTutup = new Date();
    const waktuMulai = penanganan.downtime.waktu_mulai;
    const durasiTotalMenit = Math.round((waktuTutup.getTime() - waktuMulai.getTime()) / (1000 * 60));

    const result = await prisma.$transaction(async (tx) => {
      // 1. Update penanganan -> Ditutup
      const p = await tx.penanganan.update({
        where: { id: penanganan.id },
        data: {
          status: 'Ditutup',
          waktu_verifikasi: waktuTutup,
          waktu_ditutup: waktuTutup,
          catatan_operator: catatan || 'Mesin diverifikasi pulih & berjalan normal'
        }
      });

      // 2. Update downtime -> Set waktu_selesai & durasi_menit jika belum terisi
      const d = await tx.downtime.update({
        where: { id: penanganan.downtime_id },
        data: {
          waktu_selesai: waktuTutup,
          durasi_menit: durasiTotalMenit
        }
      });

      return { p, d };
    });

    await catatLogAktivitas({
      userId: req.user.id,
      entitas: 'Penanganan',
      aksi: 'TUTUP_GANGGUAN',
      nilaiLama: penanganan,
      nilaiBaru: result,
      keterangan: `Operator memverifikasi dan menutup gangguan #${downtime_id}. Durasi total: ${durasiTotalMenit} menit`
    });

    return res.status(200).json({
      success: true,
      message: `Gangguan berhasil ditutup dan mesin kembali beroperasi normal. Durasi total: ${durasiTotalMenit} menit.`,
      data: result
    });
  } catch (error) {
    console.error('Error verifikasi dan tutup:', error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = {
  getPenangananByDowntimeId,
  mulaiPemeriksaanAwal,
  eskalasiKeTeknisi,
  mulaiPerbaikan,
  selesaikanPerbaikan,
  verifikasiDanTutup
};

