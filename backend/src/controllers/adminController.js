
const pool = require("../config/db");
const bcrypt = require('bcrypt');
const { normalizeUsername } = require('../utils/username');

const createAdminUser = async (req, res) => {
    const { fullName, email, password } = req.body || {};
    const username = normalizeUsername(req.body?.username);
    if (!username || typeof fullName !== 'string' || !fullName.trim() || fullName.trim().length > 150 ||
        typeof email !== 'string' || email.trim().length > 150 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) ||
        typeof password !== 'string' || Buffer.byteLength(password) < 8 || Buffer.byteLength(password) > 72 ||
        !/[A-Z]/.test(password) || !/[a-z]/.test(password) || !/[0-9]/.test(password)) {
        return res.status(400).json({ message: 'Enter a valid name, username, email and strong password.' });
    }
    try {
        const invitation = await pool.query(
            "SELECT 1 FROM hr_invitations WHERE LOWER(invited_email)=$1 AND status='pending' AND expires_at>NOW() LIMIT 1",
            [email.trim().toLowerCase()]
        );
        if (invitation.rowCount) return res.status(409).json({ message: 'This email has a pending HR invitation.' });
        const hash = await bcrypt.hash(password, 12);
        const result = await pool.query(
            `INSERT INTO users (role_id, full_name, email, username, password_hash, status, email_verified)
             SELECT id, $1, $2, $3, $4, 'active', TRUE FROM roles WHERE role_name='admin'
             RETURNING id, full_name, email, username, status`,
            [fullName.trim(), email.trim().toLowerCase(), username, hash]
        );
        if (!result.rowCount) return res.status(500).json({ message: 'Admin role is not configured.' });
        return res.status(201).json({ user: result.rows[0] });
    } catch (error) {
        if (error.code === '23505') return res.status(409).json({ message: error.constraint === 'users_username_key' ? 'Username already taken' : 'Email already registered' });
        console.error('Create admin error:', error.message);
        return res.status(500).json({ message: 'Failed to create admin account.' });
    }
};

// ==========================================
// GET ALL USERS
// ==========================================

const getAllUsers = async (req, res) => {
    try {
        const result = await pool.query(
            `SELECT
                u.id,
                u.full_name,
                u.email,
                u.username,
                u.phone,
                u.company_id,
                u.status,
                u.email_verified,
                u.created_at,
                r.role_name
             FROM users u
             JOIN roles r ON u.role_id = r.id
             WHERE r.role_name IN ('candidate', 'hr', 'admin') AND u.deleted_at IS NULL
             ORDER BY u.created_at DESC`
        );

        return res.status(200).json({
            success: true,
            count: result.rows.length,
            users: result.rows
        });

    } catch (error) {
        console.error("Get users error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to retrieve users"
        });
    }
};

const getAllCompanies = async (req, res) => {
    try {
        const result = await pool.query(
            `SELECT
                id,
                company_name,
                email,
                website
             FROM companies
             ORDER BY company_name ASC`
        );

        return res.status(200).json({
            success: true,
            count: result.rows.length,
            companies: result.rows
        });
    } catch (error) {
        console.error("Get all companies error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch companies"
        });
    }
};

const createCompany = async (req, res) => {
    const companyName = String(req.body?.company_name || '').trim();
    if (!companyName || companyName.length > 150) {
        return res.status(400).json({ success: false, message: 'Company name is required (maximum 150 characters).' });
    }
    try {
        const result = await pool.query(
            `INSERT INTO companies (company_name, email, website, description)
             VALUES ($1, $2, $3, $4)
             RETURNING id, company_name, email, website`,
            [companyName, req.body.email || null, req.body.website || null, req.body.description || null]
        );
        return res.status(201).json({ success: true, company: result.rows[0] });
    } catch (error) {
        console.error('Create company error:', error);
        return res.status(500).json({ success: false, message: 'Unable to create company' });
    }
};

// ==========================================
// UPDATE USER ACCOUNT STATUS
// ==========================================

const updateUserStatus = async (req, res) => {
    try {
        const userId = Number(req.params.id);
        const { status } = req.body;

        // 1. Validate user ID
        if (!Number.isSafeInteger(userId) || userId <= 0) {
            return res.status(400).json({
                success: false,
                message: "Invalid user ID"
            });
        }

        // 2. Validate status
        const allowedStatuses = [
            "pending",
            "active",
            "suspended"
        ];

        if (!allowedStatuses.includes(status)) {
            return res.status(400).json({
                success: false,
                message: "Invalid account status"
            });
        }

        // 3. Update only Candidate or HR accounts
        const result = await pool.query(
            `UPDATE users
             SET status = $1,
                 updated_at = NOW()
               WHERE id = $2 AND deleted_at IS NULL
             AND role_id IN (
                 SELECT id
                 FROM roles
                 WHERE role_name IN ('candidate', 'hr')
             )
             RETURNING
                 id,
                 full_name,
                 email,
                 role_id,
                 status`,
            [status, userId]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Candidate or HR account not found"
            });
        }

        return res.status(200).json({
            success: true,
            message: `Account status updated to ${status}`,
            user: result.rows[0]
        });

    } catch (error) {
        console.error("Update user status error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to update account status"
        });
    }
};


// ==========================================
// EXPORT CONTROLLERS
// ==========================================

module.exports = {
    createAdminUser,
    getAllUsers,
    updateUserStatus,
    getAllCompanies,
    createCompany
};
