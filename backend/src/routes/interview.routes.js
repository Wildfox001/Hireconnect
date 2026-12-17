const express = require('express');
const router = express.Router();
const { authenticate, authorizeRoles } = require('../middleware/auth.middleware');
const controller = require('../controllers/interview.controller');

router.get('/', authenticate, controller.listInterviews);
router.post('/', authenticate, authorizeRoles('hr', 'admin'), controller.scheduleInterview);
router.patch('/:id', authenticate, authorizeRoles('hr', 'admin'), controller.updateInterview);

module.exports = router;
