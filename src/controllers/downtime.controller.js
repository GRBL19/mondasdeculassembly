const prisma = require('../config/prisma');
const { catatLogAktivitas } = require('../utils/auditLog');

/**
 * Controller Modul Downtime Mesin Husky 7
 * Spesifikasi Bab III:
 * - Pencatatan lengkap: mesin, varian, kategori, alarm, penyebab, waktu_mulai/selesai, durasi otomatis.
 * - Validasi input: isian kosong ditolak, selesai < mulai ditolak, data anomali ditandai.
 * - Panduan penanganan awal alarm langsung disertakan dalam respon.
 */

// 1. Get All Downtime (dengan filter tanggal, mesin, varian, kategori, alarm, status_data)
const getAllDowntime = async (req, res) => {
  try {
    const { mesin_id, varian_id, kategori_id, alarm_id, start_date, end_date, status_data, page = 1, limit = 50 } = req.query;

    const where = {};

    if (mesin_id) where.mesin_id = parseInt(mesin_id);
    if (varian_id) where.varian_id = parseInt(varian_id);
    if (kategori_id) where.kategori_id = parseInt(kategori_id);
    if (alarm_id) where.alarm_id = parseInt(alarm_id);
    if (status_data) where.status_data = status_data;

    if (start_date || end_date) {
      where.waktu_mulai = {};
      if (start_date) where.waktu_mulai.gte = new Date(start_date);
      if (end_date) where.waktu_mulai.lte = new Date(end_date);
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const take = parseInt(limit);

    const [total, records] = await Promise.all([
      prisma.downtime.count({ where }),
      prisma.downtime.findMany({
        where,
        skip,
        take,
        orderBy: { waktu_mulai: 'desc' },
        include: {
          mesin: { select: { kode_mesin: true, nama_mesin: true } },
          varian: { select: { nama_varian: true, std_output_per_jam: true } },
          kategori: { select: { tipe: true, kelompok: true, nama: true } },
          alarm: { select: { kode_alarm: true, nama_alarm: true, panduan_awal: true } },
          pencatat: { select: { id: true, nama: true, username: true } },
          penanganan: {
            select: {
              id: true,
              status: true,
              teknisi: { select: { id: true, nama: true } },
              tindakan: true,
              waktu_eskalasi: true,
              waktu_ditutup: true
            }
          }
        }
      })
    ]);

    return res.status(200).json({
      success: true,
      data: records,
      pagination: {
        total,
        page: parseInt(page),
        limit: parseInt(limit),
        totalPages: Math.ceil(total / take)
      }
    });
  } catch (error) {
    console.error('Error saat mengambil data downtime:', error);
    return res.status(500).json({
      success: false,
      message: 'Gagal mengambil riwayat downtime',
      error: error.message
    });
  }
};

// 2. Get Downtime by ID (termasuk panduan awal alarm dan riwayat penanganan)
const getDowntimeById = async (req, res) => {
  try {
    const { id } = req.params;
    const downtime = await prisma.downtime.findUnique({
      where: { id: parseInt(id) },
      include: {
        mesin: true,
        varian: true,
        kategori: true,
        alarm: true,
        pencatat: { select: { id: true, nama: true, username: true } },
        penanganan: {
          include: {
            teknisi: { select: { id: true, nama: true, username: true } }
          }
        }
      }
    });

    if (!downtime) {
      return res.status(404).json({
        success: false,
        message: 'Data downtime tidak ditemukan'
      });
    }

    return res.status(200).json({
      success: true,
      data: downtime
    });
  } catch (error) {
    console.error('Error get downtime by id:', error);
    return res.status(500).json({
      success: false,
      message: 'Gagal mengambil detail downtime',
      error: error.message
    });
  }
};

// 3. Create Downtime Baru (Operator / Admin)
const createDowntime = async (req, res) => {
  try {
    const {
      mesin_id,
      varian_id,
      kategori_id,
      alarm_id,
      waktu_mulai,
      waktu_selesai,
      penyebab,
      sumber = 'Manual'
    } = req.body;

    // Validasi isian wajib
    if (!mesin_id || !kategori_id || !waktu_mulai) {
      return res.status(400).json({
        success: false,
        message: 'Isian wajib tidak boleh kosong (mesin_id, kategori_id, waktu_mulai)'
      });
    }

    if (req.user.role === 'Operator' && waktu_selesai) {
      return res.status(403).json({
        success: false,
        message: 'Operator hanya dapat melaporkan downtime; penyelesaian dilakukan oleh teknisi'
      });
    }

    const tMulai = new Date(waktu_mulai);
    let tSelesai = waktu_selesai ? new Date(waktu_selesai) : null;
    let durasiMenit = null;
    let statusData = 'Valid';
    let catatanAnomali = null;

    // Validasi logis waktu selesai vs waktu mulai
    if (tSelesai) {
      if (tSelesai < tMulai) {
        return res.status(400).json({
          success: false,
          message: 'Validasi Gagal: Waktu selesai tidak boleh lebih awal dari waktu mulai'
        });
      }

      // Hitung otomatis durasi dalam menit
      durasiMenit = Math.round((tSelesai.getTime() - tMulai.getTime()) / (1000 * 60));

      // Penandaan data tidak wajar / anomali
      // Contoh: durasi > 1440 menit (24 jam) dalam satu episode tanpa eskalasi
      if (durasiMenit > 1440) {
        statusData = 'Anomali';
        catatanAnomali = 'Durasi melebihi 24 jam dalam satu catatan kejadian';
      }
    }

    // Deteksi potensi tumpang tindih waktu (Overlap Check) pada mesin yang sama
    if (tSelesai) {
      const overlap = await prisma.downtime.findFirst({
        where: {
          mesin_id: parseInt(mesin_id),
          waktu_selesai: { not: null },
          OR: [
            {
              waktu_mulai: { lte: tMulai },
              waktu_selesai: { gte: tMulai }
            },
            {
              waktu_mulai: { lte: tSelesai },
              waktu_selesai: { gte: tSelesai }
            }
          ]
        }
      });

      if (overlap) {
        statusData = 'Perlu Validasi SPV';
        catatanAnomali = `Terdeteksi tumpang tindih waktu dengan downtime ID #${overlap.id}`;
      }
    }

    // Eksekusi transaksi: Buat Downtime dan otomatis inisiasi Penanganan (Status: Dilaporkan)
    const result = await prisma.$transaction(async (tx) => {
      const newDowntime = await tx.downtime.create({
        data: {
          mesin_id: parseInt(mesin_id),
          varian_id: varian_id ? parseInt(varian_id) : null,
          kategori_id: parseInt(kategori_id),
          alarm_id: alarm_id ? parseInt(alarm_id) : null,
          pencatat_id: req.user.id,
          waktu_mulai: tMulai,
          waktu_selesai: tSelesai,
          durasi_menit: durasiMenit,
          penyebab,
          status_data: statusData,
          sumber,
          catatan_anomali: catatanAnomali
        },
        include: {
          alarm: true,
          kategori: true,
          mesin: true
        }
      });

      // Otomatis buat entri penanganan status awal "Dilaporkan"
      const newPenanganan = await tx.penanganan.create({
        data: {
          downtime_id: newDowntime.id,
          status: 'Dilaporkan',
          catatan_operator: penyebab || 'Laporan gangguan awal oleh operator'
        }
      });

      return { newDowntime, newPenanganan };
    });

    // Catat Audit Trail
    await catatLogAktivitas({
      userId: req.user.id,
      entitas: 'Downtime',
      aksi: 'CREATE',
      nilaiBaru: result.newDowntime,
      keterangan: `Downtime dicatat untuk mesin ${result.newDowntime.mesin.nama_mesin}`
    });

    return res.status(201).json({
      success: true,
      message: 'Data downtime berhasil dicatat',
      data: {
        downtime: result.newDowntime,
        penanganan: result.newPenanganan,
        // Sertakan panduan awal jika alarm dipilih (seperti pada sequence diagram langkah 4)
        panduan_awal_alarm: result.newDowntime.alarm ? {
          kode_alarm: result.newDowntime.alarm.kode_alarm,
          nama_alarm: result.newDowntime.alarm.nama_alarm,
          panduan_awal: result.newDowntime.alarm.panduan_awal
        } : null
      }
    });
  } catch (error) {
    console.error('Error create downtime:', error);
    return res.status(500).json({
      success: false,
      message: 'Gagal mencatat downtime',
      error: error.message
    });
  }
};

// 4. Update Downtime (misal saat mesin kembali berjalan & operator input waktu_selesai)
const updateDowntime = async (req, res) => {
  try {
    const { id } = req.params;
    const downtimeId = parseInt(id);

    const existing = await prisma.downtime.findUnique({
      where: { id: downtimeId }
    });

    if (!existing) {
      return res.status(404).json({
        success: false,
        message: 'Data downtime tidak ditemukan'
      });
    }

    const {
      waktu_mulai,
      waktu_selesai,
      varian_id,
      kategori_id,
      alarm_id,
      penyebab,
      status_data
    } = req.body;

    const tMulai = waktu_mulai ? new Date(waktu_mulai) : existing.waktu_mulai;
    const tSelesai = waktu_selesai !== undefined 
      ? (waktu_selesai ? new Date(waktu_selesai) : null) 
      : existing.waktu_selesai;

    let durasiMenit = existing.durasi_menit;

    if (tSelesai) {
      if (tSelesai < tMulai) {
        return res.status(400).json({
          success: false,
          message: 'Validasi Gagal: Waktu selesai tidak boleh lebih awal dari waktu mulai'
        });
      }
      durasiMenit = Math.round((tSelesai.getTime() - tMulai.getTime()) / (1000 * 60));
    }

    const updated = await prisma.downtime.update({
      where: { id: downtimeId },
      data: {
        waktu_mulai: tMulai,
        waktu_selesai: tSelesai,
        durasi_menit: durasiMenit,
        varian_id: varian_id !== undefined ? (varian_id ? parseInt(varian_id) : null) : existing.varian_id,
        kategori_id: kategori_id ? parseInt(kategori_id) : existing.kategori_id,
        alarm_id: alarm_id !== undefined ? (alarm_id ? parseInt(alarm_id) : null) : existing.alarm_id,
        penyebab: penyebab !== undefined ? penyebab : existing.penyebab,
        status_data: status_data || existing.status_data
      },
      include: {
        mesin: true,
        varian: true,
        kategori: true,
        alarm: true
      }
    });

    // Catat audit trail
    await catatLogAktivitas({
      userId: req.user.id,
      entitas: 'Downtime',
      aksi: 'UPDATE',
      nilaiLama: existing,
      nilaiBaru: updated,
      keterangan: `Update data downtime ID #${downtimeId}`
    });

    return res.status(200).json({
      success: true,
      message: 'Data downtime berhasil diperbarui',
      data: updated
    });
  } catch (error) {
    console.error('Error update downtime:', error);
    return res.status(500).json({
      success: false,
      message: 'Gagal memperbarui downtime',
      error: error.message
    });
  }
};

// 5. Delete Downtime (Khusus Admin Sistem / SPV Produksi)
const deleteDowntime = async (req, res) => {
  try {
    const { id } = req.params;
    const downtimeId = parseInt(id);

    const existing = await prisma.downtime.findUnique({
      where: { id: downtimeId }
    });

    if (!existing) {
      return res.status(404).json({
        success: false,
        message: 'Data downtime tidak ditemukan'
      });
    }

    await prisma.downtime.delete({
      where: { id: downtimeId }
    });

    await catatLogAktivitas({
      userId: req.user.id,
      entitas: 'Downtime',
      aksi: 'DELETE',
      nilaiLama: existing,
      keterangan: `Hapus data downtime ID #${downtimeId}`
    });

    return res.status(200).json({
      success: true,
      message: `Data downtime ID #${downtimeId} berhasil dihapus`
    });
  } catch (error) {
    console.error('Error delete downtime:', error);
    return res.status(500).json({
      success: false,
      message: 'Gagal menghapus data downtime',
      error: error.message
    });
  }
};

module.exports = {
  getAllDowntime,
  getDowntimeById,
  createDowntime,
  updateDowntime,
  deleteDowntime
};

