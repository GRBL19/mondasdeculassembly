const express = require('express');
const router = express.Router();
const authController = require('../controllers/auth.controller');
const authMiddleware = require('../middlewares/auth.middleware');

// Public route: Login (Satu akun terkunci pada satu peran)
router.post('/login', authController.login);

// Protected route: Profile info user saat ini
router.get('/me', authMiddleware, authController.getProfile);
router.post('/logout', authMiddleware, authController.logout);

module.exports = router;

