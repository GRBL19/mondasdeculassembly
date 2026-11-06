const express = require('express');
const router = express.Router();

const authRoutes = require('./auth.routes');
const downtimeRoutes = require('./downtime.routes');
const penangananRoutes = require('./penanganan.routes');
const masterRoutes = require('./master.routes');

// Health Check API
router.get('/health', (req, res) => {
  res.status(200).json({
    status: 'OK',
    app: 'Sistem Informasi Monitoring Downtime Husky 7 - Plant Cikarang',
    timestamp: new Date().toISOString()
  });
});

// Routing Modul Utama
router.use('/auth', authRoutes);
router.use('/downtime', downtimeRoutes);
router.use('/penanganan', penangananRoutes);
router.use('/master', masterRoutes);

module.exports = router;

