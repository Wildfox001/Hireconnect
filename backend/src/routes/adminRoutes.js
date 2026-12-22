
const express = require("express");
const router = express.Router();

const authenticateToken = require("../middleware/authMiddleware");
const authorizeRoles = require("../middleware/roleMiddleware");
const validateEmail = require("../middleware/emailMiddleware");

const {
    createAdminUser,
    getAllUsers,
    updateUserStatus,
    getAllCompanies,
    createCompany
} = require("../controllers/adminController");

const {
    createHrInvitation,
    getHrInvitations,
    revokeHrInvitation
} = require("../controllers/hrInvitationController");

// All routes below require an authenticated Admin
router.use(authenticateToken, authorizeRoles("admin"));
router.get("/audit-events", async (req, res, next) => {
    try {
        const pool = require("../config/db");
        const result = await pool.query(
            `SELECT e.id, e.action, e.resource_path, e.created_at, u.full_name AS actor_name
             FROM audit_events e LEFT JOIN users u ON u.id = e.actor_id
             ORDER BY e.created_at DESC, e.id DESC LIMIT 100`
        );
        res.json({ events: result.rows });
    } catch (error) { next(error); }
});
router.post('/admins', createAdminUser);

// Get all users
router.get("/users", getAllUsers);
router.get("/companies", getAllCompanies);
router.post("/companies", createCompany);
router.get("/hr-invitations", getHrInvitations);

// Update user status
router.patch("/users/:id/status", updateUserStatus);

// HR invitation management
router.post("/hr-invitations", validateEmail, createHrInvitation);
router.patch("/hr-invitations/:id/revoke", revokeHrInvitation);

module.exports = router;
