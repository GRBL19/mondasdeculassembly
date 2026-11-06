const express = require('express');
const router = express.Router();
const penangananController = require('../controllers/penanganan.controller');
const authMiddleware = require('../middlewares/auth.middleware');
const authorizeRoles = require('../middlewares/rbac.middleware');

router.use(authMiddleware);

// GET /api/penanganan/:downtime_id
router.get(
  '/:downtime_id',
  authorizeRoles('Operator', 'Teknisi', 'SPV Produksi', 'QA', 'Admin Sistem'),
  penangananController.getPenangananByDowntimeId
);

// 1. Operator memulai pemeriksaan awal (Tahap 1)
router.post(
  '/:downtime_id/pemeriksaan-awal',
  authorizeRoles('Operator', 'Admin Sistem'),
  penangananController.mulaiPemeriksaanAwal
);

// 2. Operator eskalasi gangguan ke Teknisi (Tahap 2)
router.post(
  '/:downtime_id/eskalasi',
  authorizeRoles('Operator', 'Admin Sistem'),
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

// 5. Operator verifikasi pemulihan & tutup gangguan (Tahap 5 - Final)
router.post(
  '/:downtime_id/verifikasi-tutup',
  authorizeRoles('Operator', 'Admin Sistem'),
  penangananController.verifikasiDanTutup
);

module.exports = router;

