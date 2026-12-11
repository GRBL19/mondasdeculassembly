const express = require('express');
const router = express.Router();

const authRoutes = require('./auth.routes');
const downtimeRoutes = require('./downtime.routes');
const penangananRoutes = require('./penanganan.routes');
const masterRoutes = require('./master.routes');
const checklistRoutes = require('./checklist.routes');
const maintenanceRoutes = require('./maintenance.routes');
const adminRoutes = require('./admin.routes');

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
router.use('/checklist-am', checklistRoutes);
router.use('/maintenance', maintenanceRoutes);
router.use('/admin', adminRoutes);

module.exports = router;

