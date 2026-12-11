const express = require('express');
const router = express.Router();
const maintenanceController = require('../controllers/maintenance.controller');
const authMiddleware = require('../middlewares/auth.middleware');
const authorizeRoles = require('../middlewares/rbac.middleware');

const supervisorRoles = ['Production Supervisor', 'SPV Produksi', 'Admin Sistem', 'Admin'];
const maintenanceReaders = ['Operator', 'Teknisi', ...supervisorRoles];

router.use(authMiddleware);

router.get('/overview', authorizeRoles(...supervisorRoles), maintenanceController.getOverview);

router.get('/am/items', authorizeRoles(...maintenanceReaders), maintenanceController.getAmItems);
router.post('/am/items', authorizeRoles('Admin Sistem', 'Admin'), maintenanceController.createAmItem);
router.put('/am/items/:id', authorizeRoles('Admin Sistem', 'Admin'), maintenanceController.updateAmItem);
router.delete('/am/items/:id', authorizeRoles('Admin Sistem', 'Admin'), maintenanceController.deleteAmItem);

router.get('/am/checklist', authorizeRoles(...maintenanceReaders), maintenanceController.getAmChecklists);
router.post('/am/checklist', authorizeRoles('Operator'), maintenanceController.createAmChecklist);
router.get('/am/compliance', authorizeRoles(...supervisorRoles), maintenanceController.getAmCompliance);

router.get('/pm/jadwal', authorizeRoles('Teknisi', ...supervisorRoles), maintenanceController.getSchedules);
router.post('/pm/jadwal', authorizeRoles('Teknisi', 'Admin Sistem', 'Admin'), maintenanceController.createSchedule);
router.put('/pm/jadwal/:id', authorizeRoles('Admin Sistem', 'Admin'), maintenanceController.updateSchedule);
router.delete('/pm/jadwal/:id', authorizeRoles('Admin Sistem', 'Admin'), maintenanceController.deleteSchedule);
router.post('/pm/realisasi', authorizeRoles('Teknisi'), maintenanceController.createRealisasi);

// Keep the earlier maintenance URLs available for existing clients.
router.get('/pm', authorizeRoles('Teknisi', ...supervisorRoles), maintenanceController.getSchedules);
router.post('/pm/:id/realisasi', authorizeRoles('Teknisi'), maintenanceController.createRealisasi);

module.exports = router;
