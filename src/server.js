require('dotenv').config();
const app = require('./app');

const PORT = process.env.PORT || 5000;

if (process.env.NODE_ENV !== 'production') {
  app.listen(PORT, () => {
    console.log('====================================================');
    console.log(`🚀 Server Monitoring Downtime Husky 7 berjalan di port: ${PORT}`);
    console.log(`🌐 Base URL: http://localhost:${PORT}`);
    console.log(`📋 Environment: ${process.env.NODE_ENV || 'development'}`);
    console.log('====================================================');
  });
}

module.exports = app;