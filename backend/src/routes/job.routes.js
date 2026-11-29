const express = require('express');
const router = express.Router();
const { authenticate, authorizeRoles } = require('../middleware/auth.middleware');
const jobController = require('../controllers/job.controller');

router.get('/', authenticate, jobController.listJobs);
router.post('/', authenticate, authorizeRoles('hr', 'admin'), jobController.createJob);
router.patch('/:id', authenticate, authorizeRoles('hr', 'admin'), jobController.updateJob);
router.delete('/:id', authenticate, authorizeRoles('hr', 'admin'), jobController.deleteJob);

module.exports = router;
