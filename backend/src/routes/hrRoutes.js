
const express = require("express");
const router = express.Router();

const authenticateToken = require("../middleware/authMiddleware");
const requireCompanyAccess = require("../middleware/companyMiddleware");

const {
    getCompanyJobs
} = require("../controllers/hrController");

// All HR routes require authentication and company access
router.use(authenticateToken, requireCompanyAccess);

// Get jobs belonging to the logged-in HR's company
router.get("/jobs", getCompanyJobs);

module.exports = router;
