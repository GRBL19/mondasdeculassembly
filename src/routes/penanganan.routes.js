const express = require('express');
const router = express.Router();
const penangananController = require('../controllers/penanganan.controller');
const authMiddleware = require('../middlewares/auth.middleware');
const authorizeRoles = require('../middlewares/rbac.middleware');

router.use(authMiddleware);

// GET /api/penanganan/:downtime_id
router.get(
  '/:downtime_id',
  authorizeRoles('Operator', 'Teknisi', 'Production Supervisor', 'SPV Produksi', 'Admin Sistem'),
  penangananController.getPenangananByDowntimeId
);

// Pemeriksaan awal / eskalasi hanya tersedia untuk admin; operator cukup melaporkan.
router.post(
  '/:downtime_id/pemeriksaan-awal',
  authorizeRoles('Admin Sistem'),
  penangananController.mulaiPemeriksaanAwal
);

router.post(
  '/:downtime_id/eskalasi',
  authorizeRoles('Admin Sistem'),
  penangananController.eskalasiKeTeknisi
);

// 3. Teknisi mulai perbaikan (Tahap 3)
router.post(
  '/:downtime_id/mulai-perbaikan',
  authorizeRoles('Teknisi', 'Admin Sistem'),
  penangananController.mulaiPerbaikan
);

// 4. Teknisi selesai perbaikan & catat tindakan (Tahap 4)
router.post(
  '/:downtime_id/selesai-perbaikan',
  authorizeRoles('Teknisi', 'Admin Sistem'),
  penangananController.selesaikanPerbaikan
);

// 6. Generic update / patch status penanganan
router.patch(
  '/:downtime_id',
  authorizeRoles('Teknisi', 'Production Supervisor', 'SPV Produksi', 'Admin Sistem'),
  penangananController.selesaikanPerbaikan
);

module.exports = router;
