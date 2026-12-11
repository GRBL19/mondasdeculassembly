const jwt = require('jsonwebtoken');
const prisma = require('../config/prisma');

const authMiddleware = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        success: false,
        message: 'Akses ditolak: Token otentikasi tidak disediakan'
      });
    }

    const token = authHeader.split(' ')[1];
    const secret = process.env.JWT_SECRET || 'husky7_secret_fallback';

    const decoded = jwt.verify(token, secret);

    // Ambil data user beserta role terkininya
    const user = await prisma.user.findUnique({
      where: { id: decoded.id },
      include: {
        role: true
      }
    });

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Pengguna tidak ditemukan di sistem'
      });
    }

    if (!user.aktif) {
      return res.status(403).json({
        success: false,
        message: 'Akun Anda dinonaktifkan. Silakan hubungi Admin Sistem'
      });
    }

    // Satu akun terkunci pada satu peran
    req.user = {
      id: user.id,
      username: user.username,
      nama: user.nama,
      role_id: user.role_id,
      role: user.role.nama_role // 'Operator', 'Teknisi', 'Production Supervisor', 'Admin Sistem'
    };

    next();
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({
        success: false,
        message: 'Sesi token telah kedaluwarsa, silakan login kembali'
      });
    }
    return res.status(401).json({
      success: false,
      message: 'Token otentikasi tidak valid'
    });
  }
};

module.exports = authMiddleware;

