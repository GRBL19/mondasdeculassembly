const bcrypt = require('bcryptjs');
const prisma = require('../config/prisma');
const { catatLogAktivitas } = require('../utils/auditLog');

const MASTER_RESOURCES = {
  mesin: { model: 'mesin', fields: ['kode_mesin', 'nama_mesin'], required: ['kode_mesin', 'nama_mesin'] },
  varian: { model: 'varian', fields: ['nama_varian', 'std_output_per_jam'], required: ['nama_varian', 'std_output_per_jam'] },
  kategori: { model: 'kategoriDT', fields: ['tipe', 'kelompok', 'nama'], required: ['tipe', 'kelompok', 'nama'] },
  alarm: { model: 'alarm', fields: ['kode_alarm', 'nama_alarm', 'panduan_awal'], required: ['kode_alarm', 'nama_alarm', 'panduan_awal'] }
};

const getConfig = resource => MASTER_RESOURCES[resource];

const pickMasterFields = (resource, body) => {
  const config = getConfig(resource);
  if (!config) return null;

  const data = {};
  for (const field of config.fields) {
    if (body[field] !== undefined) {
      data[field] = field === 'std_output_per_jam' ? Number(body[field]) : body[field];
    }
  }
  return data;
};

const getMasterData = async (req, res) => {
  const config = getConfig(req.params.resource);
  if (!config) return res.status(404).json({ success: false, message: 'Jenis master data tidak dikenal.' });

  try {
    const data = await prisma[config.model].findMany({ orderBy: { id: 'asc' } });
    return res.status(200).json({ success: true, data });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Gagal mengambil master data.' });
  }
};

const createMasterData = async (req, res) => {
  const { resource } = req.params;
  const config = getConfig(resource);
  if (!config) return res.status(404).json({ success: false, message: 'Jenis master data tidak dikenal.' });

  const data = pickMasterFields(resource, req.body);
  if (config.required.some(field => data[field] === undefined || data[field] === '')) {
    return res.status(400).json({ success: false, message: 'Lengkapi semua field wajib master data.' });
  }

  try {
    const created = await prisma[config.model].create({ data });
    await catatLogAktivitas({ userId: req.user.id, entitas: 'Master', aksi: 'CREATE', nilaiBaru: created, keterangan: `Master ${resource} ditambahkan` });
    return res.status(201).json({ success: true, data: created });
  } catch (error) {
    const status = error.code === 'P2002' ? 409 : 500;
    return res.status(status).json({ success: false, message: error.code === 'P2002' ? 'Data unik tersebut sudah digunakan.' : 'Gagal menambah master data.' });
  }
};

const updateMasterData = async (req, res) => {
  const { resource, id } = req.params;
  const config = getConfig(resource);
  if (!config) return res.status(404).json({ success: false, message: 'Jenis master data tidak dikenal.' });

  const data = pickMasterFields(resource, req.body);
  if (Object.keys(data).length === 0) return res.status(400).json({ success: false, message: 'Tidak ada field untuk diperbarui.' });

  try {
    const previous = await prisma[config.model].findUnique({ where: { id: Number(id) } });
    if (!previous) return res.status(404).json({ success: false, message: 'Master data tidak ditemukan.' });
    const updated = await prisma[config.model].update({ where: { id: Number(id) }, data });
    await catatLogAktivitas({ userId: req.user.id, entitas: 'Master', aksi: 'UPDATE', nilaiLama: previous, nilaiBaru: updated, keterangan: `Master ${resource} diperbarui` });
    return res.status(200).json({ success: true, data: updated });
  } catch (error) {
    const status = error.code === 'P2002' ? 409 : 500;
    return res.status(status).json({ success: false, message: error.code === 'P2002' ? 'Data unik tersebut sudah digunakan.' : 'Gagal memperbarui master data.' });
  }
};

const deleteMasterData = async (req, res) => {
  const { resource, id } = req.params;
  const config = getConfig(resource);
  if (!config) return res.status(404).json({ success: false, message: 'Jenis master data tidak dikenal.' });

  try {
    const previous = await prisma[config.model].findUnique({ where: { id: Number(id) } });
    if (!previous) return res.status(404).json({ success: false, message: 'Master data tidak ditemukan.' });
    await prisma[config.model].delete({ where: { id: Number(id) } });
    await catatLogAktivitas({ userId: req.user.id, entitas: 'Master', aksi: 'DELETE', nilaiLama: previous, keterangan: `Master ${resource} dihapus` });
    return res.status(200).json({ success: true });
  } catch (error) {
    return res.status(error.code === 'P2003' ? 409 : 500).json({
      success: false,
      message: error.code === 'P2003' ? 'Data sedang digunakan dan tidak dapat dihapus.' : 'Gagal menghapus master data.'
    });
  }
};

const getRoles = async (req, res) => {
  try {
    const roles = await prisma.role.findMany({ orderBy: { id: 'asc' } });
    return res.status(200).json({ success: true, data: roles });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Gagal mengambil daftar role.' });
  }
};

const getUsers = async (req, res) => {
  try {
    const users = await prisma.user.findMany({
      select: {
        id: true,
        nama: true,
        username: true,
        role_id: true,
        aktif: true,
        created_at: true,
        role: { select: { id: true, nama_role: true } }
      },
      orderBy: { id: 'asc' }
    });
    return res.status(200).json({ success: true, data: users });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Gagal mengambil akun pengguna.' });
  }
};

const createUser = async (req, res) => {
  try {
    const { nama, username, role_id, password } = req.body;
    if (!nama || !username || !role_id || !password) {
      return res.status(400).json({ success: false, message: 'Nama, username, role, dan password wajib diisi.' });
    }
    const created = await prisma.user.create({
      data: {
        nama,
        username,
        role_id: Number(role_id),
        password_hash: await bcrypt.hash(password, 10),
        aktif: true
      },
      select: { id: true, nama: true, username: true, role_id: true, aktif: true }
    });
    await catatLogAktivitas({ userId: req.user.id, entitas: 'User', aksi: 'CREATE', nilaiBaru: created, keterangan: `Akun ${created.username} dibuat` });
    return res.status(201).json({ success: true, data: created });
  } catch (error) {
    const status = error.code === 'P2002' ? 409 : 500;
    return res.status(status).json({ success: false, message: error.code === 'P2002' ? 'Username sudah digunakan.' : 'Gagal membuat akun.' });
  }
};

const updateUser = async (req, res) => {
  const userId = Number(req.params.id);
  const { nama, username, role_id, aktif, password } = req.body;
  if (req.user.id === userId && (aktif === false || (role_id !== undefined && Number(role_id) !== req.user.role_id))) {
    return res.status(400).json({ success: false, message: 'Admin tidak dapat menonaktifkan atau mengganti role akunnya sendiri.' });
  }

  const data = {};
  if (nama !== undefined) data.nama = nama;
  if (username !== undefined) data.username = username;
  if (role_id !== undefined) data.role_id = Number(role_id);
  if (aktif !== undefined) data.aktif = Boolean(aktif);
  if (password) data.password_hash = await bcrypt.hash(password, 10);
  if (Object.keys(data).length === 0) return res.status(400).json({ success: false, message: 'Tidak ada perubahan akun.' });

  try {
    const previous = await prisma.user.findUnique({ where: { id: userId }, select: { id: true, nama: true, username: true, role_id: true, aktif: true } });
    if (!previous) return res.status(404).json({ success: false, message: 'Akun tidak ditemukan.' });
    const updated = await prisma.user.update({
      where: { id: userId },
      data,
      select: { id: true, nama: true, username: true, role_id: true, aktif: true }
    });
    await catatLogAktivitas({ userId: req.user.id, entitas: 'User', aksi: 'UPDATE', nilaiLama: previous, nilaiBaru: updated, keterangan: `Akun ${updated.username} diperbarui` });
    return res.status(200).json({ success: true, data: updated });
  } catch (error) {
    const status = error.code === 'P2002' ? 409 : 500;
    return res.status(status).json({ success: false, message: error.code === 'P2002' ? 'Username sudah digunakan.' : 'Gagal memperbarui akun.' });
  }
};

const getAuthAudit = async (req, res) => {
  try {
    const logs = await prisma.logAktivitas.findMany({
      where: { entitas: 'Auth', aksi: { in: ['LOGIN', 'LOGOUT'] } },
      include: { user: { select: { id: true, nama: true, username: true } } },
      orderBy: { waktu: 'desc' },
      take: 500
    });
    return res.status(200).json({ success: true, data: logs });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Gagal mengambil log login/logout.' });
  }
};

module.exports = {
  getMasterData,
  createMasterData,
  updateMasterData,
  deleteMasterData,
  getRoles,
  getUsers,
  createUser,
  updateUser,
  getAuthAudit
};
