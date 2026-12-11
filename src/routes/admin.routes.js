const express = require('express');
const router = express.Router();
const adminController = require('../controllers/admin.controller');
const authMiddleware = require('../middlewares/auth.middleware');
const authorizeRoles = require('../middlewares/rbac.middleware');

router.use(authMiddleware, authorizeRoles('Admin Sistem'));

router.get('/master/:resource', adminController.getMasterData);
router.post('/master/:resource', adminController.createMasterData);
router.put('/master/:resource/:id', adminController.updateMasterData);
router.delete('/master/:resource/:id', adminController.deleteMasterData);

router.get('/roles', adminController.getRoles);
router.get('/users', adminController.getUsers);
router.post('/users', adminController.createUser);
router.put('/users/:id', adminController.updateUser);
router.get('/audit/auth', adminController.getAuthAudit);

module.exports = router;
