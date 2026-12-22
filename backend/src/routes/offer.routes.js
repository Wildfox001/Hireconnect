const express = require('express');
const router = express.Router();
const { authenticate, authorizeRoles } = require('../middleware/auth.middleware');
const controller = require('../controllers/offer.controller');

router.get('/', authenticate, controller.listOffers);
router.get('/:id/letter', authenticate, authorizeRoles('hr', 'admin', 'candidate'), controller.downloadLetter);
router.post('/', authenticate, authorizeRoles('hr', 'admin'), controller.issueOffer);
router.patch('/:id/response', authenticate, authorizeRoles('candidate'), controller.respondToOffer);

module.exports = router;
