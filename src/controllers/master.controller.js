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

// 5. Get Notifikasi User Login Terkini
const getNotifikasiUser = async (req, res) => {
  try {
    const notifikasis = await prisma.notifikasi.findMany({
      where: { penerima_id: req.user.id },
      orderBy: { waktu_kirim: 'desc' },
      take: 20
    });
    return res.status(200).json({ success: true, data: notifikasis });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// 6. Tandai Notifikasi Dibaca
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

module.exports = {
  getMesin,
  getVarian,
  getKategori,
  getAlarm,
  getNotifikasiUser,
  markNotifikasiDibaca
};

