const express = require('express');
const router = express.Router();
const { authenticate, authorizeRoles } = require('../middleware/auth.middleware');
const applicationController = require('../controllers/application.controller');

router.get('/', authenticate, applicationController.listApplications);
router.post('/', authenticate, authorizeRoles('candidate'), applicationController.applyToJob);
router.patch('/:id', authenticate, authorizeRoles('hr', 'admin'), applicationController.updateApplication);
router.patch('/:id/offer-response', authenticate, authorizeRoles('candidate'), applicationController.respondToOffer);

module.exports = router;
