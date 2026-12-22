
const express = require("express");
const router = express.Router();

const {
    register,
    login,
    listCandidates,
    getCandidateProfile,
    updateCandidateProfile,
    updateUsername
} = require("../controllers/authController");

const authenticateToken = require("../middleware/authMiddleware");
const accountController = require("../controllers/account.controller");
const { rateLimit } = require("express-rate-limit");
const accountActionLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    keyGenerator: (req) => String(req.user.id),
    message: { message: "Too many sensitive account attempts. Please try again later." }
});
const authorizeRoles = require("../middleware/roleMiddleware");

const {
    acceptHrInvitation
} = require("../controllers/hrInvitationController");

const { authLimiter } = require("../middleware/rateLimitMiddleware");

const validatePassword = require("../middleware/passwordMiddleware");

const validateEmail = require("../middleware/emailMiddleware");

router.post("/register",authLimiter ,validateEmail, validatePassword , register);
router.post("/login", authLimiter, login);

// Protected route: any authenticated user
router.get("/me", authenticateToken, (req, res) => {
    res.status(200).json({
        success: true,
        message: "Authentication successful",
        user: req.user
    });
});

router.get("/candidates", authenticateToken, authorizeRoles("hr", "admin"), listCandidates);
router.get("/profile", authenticateToken, authorizeRoles("candidate"), getCandidateProfile);
router.patch("/username", authenticateToken, updateUsername);
router.patch("/profile", authenticateToken, authorizeRoles("candidate"), updateCandidateProfile);
router.post("/change-password", authenticateToken, accountActionLimiter, accountController.changePassword);
router.delete("/account", authenticateToken, accountActionLimiter, accountController.deleteAccount);

router.post("/accept-hr-invitation", authLimiter, validatePassword, acceptHrInvitation);

module.exports = router;
