const express = require('express');
const router = express.Router();
const masterController = require('../controllers/master.controller');
const authMiddleware = require('../middlewares/auth.middleware');

router.use(authMiddleware);

// Master Data Dropdowns
router.get('/mesin', masterController.getMesin);
router.get('/varian', masterController.getVarian);
router.get('/kategori', masterController.getKategori);
router.get('/alarm', masterController.getAlarm);

// Notifikasi User
router.put('/notifikasi/read-all', masterController.markAllNotifikasiDibaca);
router.get('/notifikasi', masterController.getNotifikasiUser);
router.put('/notifikasi/:id/read', masterController.markNotifikasiDibaca);

module.exports = router;

