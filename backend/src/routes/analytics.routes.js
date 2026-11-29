const express = require('express');
const router = express.Router();
const { authenticate, authorizeRoles } = require('../middleware/auth.middleware');
const analyticsController = require('../controllers/analytics.controller');

router.get(
  '/hiring',
  authenticate,
  authorizeRoles('admin', 'hr'),
  analyticsController.getHiringAnalytics
);

module.exports = router;