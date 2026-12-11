const express = require('express');
const router = express.Router();
const checklistController = require('../controllers/checklist.controller');
const authMiddleware = require('../middlewares/auth.middleware');
const authorizeRoles = require('../middlewares/rbac.middleware');

router.use(authMiddleware);

router.get(
  '/',
  authorizeRoles('Production Supervisor', 'SPV Produksi', 'Admin Sistem'),
  checklistController.getChecklistAM
);

router.post(
  '/',
  authorizeRoles('Operator', 'Admin Sistem'),
  checklistController.createChecklistAM
);

module.exports = router;
