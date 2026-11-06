/**
 * RBAC (Role-Based Access Control) Middleware
 * Mengunci akses endpoint berdasarkan 5 peran sistem:
 * 1. Operator
 * 2. Teknisi
 * 3. SPV Produksi
 * 4. QA
 * 5. Admin Sistem
 *
 * Contoh penggunaan:
 * router.post('/downtime', authMiddleware, authorizeRoles('Operator', 'Admin Sistem'), downtimeController.create);
 */
const authorizeRoles = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user || !req.user.role) {
      return res.status(401).json({
        success: false,
        message: 'Pengguna belum terautentikasi'
      });
    }

    const userRole = req.user.role;

    // Cek apakah peran user termasuk dalam peran yang diizinkan
    if (!allowedRoles.includes(userRole)) {
      return res.status(403).json({
        success: false,
        message: `Akses ditolak: Peran '${userRole}' tidak memiliki izin untuk mengakses endpoint ini`,
        allowedRoles
      });
    }

    next();
  };
};

module.exports = authorizeRoles;

