const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const prisma = require('../config/prisma');
const { catatLogAktivitas } = require('../utils/auditLog');

/**
 * Controller Autentikasi Pengguna
 * Aturan: Satu akun terkunci pada satu peran tetap (tanpa opsi ganti role setelah login)
 */
const login = async (req, res) => {
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      return res.status(400).json({
        success: false,
        message: 'Username dan password wajib diisi'
      });
    }

    const user = await prisma.user.findUnique({
      where: { username },
      include: {
        role: true
      }
    });

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Username atau password tidak sesuai'
      });
    }

    if (!user.aktif) {
      return res.status(403).json({
        success: false,
        message: 'Akun Anda dinonaktifkan. Hubungi Admin Sistem'
      });
    }

    const isMatch = await bcrypt.compare(password, user.password_hash);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Username atau password tidak sesuai'
      });
    }

    // Generate JWT token yang memuat role terkunci
    const secret = process.env.JWT_SECRET || 'husky7_secret_fallback';
    const expiresIn = process.env.JWT_EXPIRES_IN || '8h';

    const token = jwt.sign(
      {
        id: user.id,
        username: user.username,
        role: user.role.nama_role
      },
      secret,
      { expiresIn }
    );

    // Catat log login
    await catatLogAktivitas({
      userId: user.id,
      entitas: 'Auth',
      aksi: 'LOGIN',
      keterangan: `Pengguna ${user.username} login dengan peran ${user.role.nama_role}`
    });

    return res.status(200).json({
      success: true,
      message: 'Login berhasil',
      data: {
        token,
        user: {
          id: user.id,
          username: user.username,
          nama: user.nama,
          role: user.role.nama_role,
          role_id: user.role.id
        }
      }
    });
  } catch (error) {
    console.error('Error saat login:', error);
    return res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan pada server saat login',
      error: error.message
    });
  }
};

const getProfile = async (req, res) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
      select: {
        id: true,
        nama: true,
        username: true,
        aktif: true,
        created_at: true,
        role: {
          select: {
            id: true,
            nama_role: true
          }
        }
      }
    });

    return res.status(200).json({
      success: true,
      data: user
    });
  } catch (error) {
    console.error('Error get profile:', error);
    return res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan mengambil profil pengguna',
      error: error.message
    });
  }
};

const logout = async (req, res) => {
  await catatLogAktivitas({
    userId: req.user.id,
    entitas: 'Auth',
    aksi: 'LOGOUT',
    keterangan: `Pengguna ${req.user.username} logout`
  });
  return res.status(200).json({ success: true, message: 'Logout tercatat.' });
};

module.exports = {
  login,
  getProfile,
  logout
};

