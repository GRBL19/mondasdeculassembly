const express = require('express');
const router = express.Router();
const downtimeController = require('../controllers/downtime.controller');
const authMiddleware = require('../middlewares/auth.middleware');
const authorizeRoles = require('../middlewares/rbac.middleware');

// Semua endpoint downtime membutuhkan login
router.use(authMiddleware);

// GET /api/downtime
// Dapat diakses oleh Operator, Teknisi, Production Supervisor / SPV, dan Admin Sistem
router.get(
  '/',
  authorizeRoles('Operator', 'Teknisi', 'Production Supervisor', 'SPV Produksi', 'Admin Sistem'),
  downtimeController.getAllDowntime
);

// GET /api/downtime/:id
// Detail downtime + panduan awal alarm + status penanganan
router.get(
  '/:id',
  authorizeRoles('Operator', 'Teknisi', 'Production Supervisor', 'SPV Produksi', 'Admin Sistem'),
  downtimeController.getDowntimeById
);

// POST /api/downtime
// Catat kejadian downtime baru (Operator & Admin Sistem)
router.post(
  '/',
  authorizeRoles('Operator', 'Admin Sistem'),
  downtimeController.createDowntime
);

// PUT /api/downtime/:id
// Update downtime (misal input waktu_selesai atau koreksi data)
router.put(
  '/:id',
  authorizeRoles('Production Supervisor', 'SPV Produksi', 'Admin Sistem'),
  downtimeController.updateDowntime
);

// PATCH /api/downtime/:id (alias update)
router.patch(
  '/:id',
  authorizeRoles('Production Supervisor', 'SPV Produksi', 'Admin Sistem'),
  downtimeController.updateDowntime
);

// DELETE /api/downtime/:id
// Hapus downtime jika salah input (Hanya Production Supervisor / SPV & Admin Sistem)
router.delete(
  '/:id',
  authorizeRoles('Production Supervisor', 'SPV Produksi', 'Admin Sistem'),
  downtimeController.deleteDowntime
);

module.exports = router;
