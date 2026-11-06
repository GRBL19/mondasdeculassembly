const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const apiRoutes = require('./routes');

const app = express();

// Middlewares
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

if (process.env.NODE_ENV !== 'test') {
  app.use(morgan('dev'));
}

// Prefix Routes
app.use('/api', apiRoutes);

// Root
app.get('/', (req, res) => {
  res.json({
    message: 'Backend API Sistem Informasi Monitoring Downtime Husky 7',
    company: 'PT Uniplastindo Interbuana - Plant Cikarang',
    developer: 'Kelompok Decul Assembly - Telkom University 2026',
    endpoints: {
      health: '/api/health',
      auth: '/api/auth/login',
      downtime: '/api/downtime',
      penanganan: '/api/penanganan/:downtime_id',
      master: '/api/master'
    }
  });
});

// 404 Handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `Endpoint ${req.originalUrl} tidak ditemukan`
  });
});

// Global Error Handler
app.use((err, req, res, next) => {
  console.error('Unhandled Application Error:', err);
  res.status(err.status || 500).json({
    success: false,
    message: err.message || 'Terjadi kesalahan internal pada server'
  });
});

module.exports = app;

