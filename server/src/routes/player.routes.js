const express = require('express');
const rateLimit = require('express-rate-limit');
const playerController = require('../controllers/player.controller');
const { requireAuth } = require('../middleware/auth.middleware');

const router = express.Router();

const refreshLimiter = rateLimit({
  windowMs: 5 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    data: null,
    message: 'Too many refresh requests. Please wait a moment.',
  },
});

router.get('/profile', requireAuth, playerController.getProfile);
router.post('/refresh', requireAuth, refreshLimiter, playerController.refreshProfile);

module.exports = router;
