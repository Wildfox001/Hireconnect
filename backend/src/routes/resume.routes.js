const express = require('express');
const router = express.Router();
const { upload, verifyMagicBytes } = require('../middleware/upload.middleware');
const { authenticate, authorizeRoles } = require('../middleware/auth.middleware');
const resumeController = require('../controllers/resume.controller');

router.post(
  '/upload',
  authenticate,
  authorizeRoles('candidate', 'hr', 'admin'),
  (req, res, next) => {
    upload.single('resume')(req, res, (err) => {
      if (err) return res.status(400).json({ error: err.message });
      next();
    });
  },
  verifyMagicBytes,
  resumeController.uploadResume
);

router.get(
  '/',
  authenticate,
  authorizeRoles('candidate', 'hr', 'admin'),
  resumeController.listResumes
);

router.get(
  '/:id/download',
  authenticate,
  authorizeRoles('candidate', 'hr', 'admin'),
  resumeController.downloadResume
);

router.delete(
  '/:id',
  authenticate,
  authorizeRoles('candidate', 'hr', 'admin'),
  resumeController.deleteResume
);

module.exports = router;