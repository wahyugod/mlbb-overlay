const express = require('express');
const overlayController = require('../controllers/overlay.controller');
const { requireAuth } = require('../middleware/auth.middleware');

const router = express.Router();

// Static settings routes MUST be registered before the dynamic :slug route
router.get('/settings', requireAuth, overlayController.getSettings);
router.patch('/settings', requireAuth, overlayController.updateSettings);
router.get('/:slug', overlayController.getOverlayBySlug);

module.exports = router;
