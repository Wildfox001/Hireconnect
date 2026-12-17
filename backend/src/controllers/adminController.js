
const pool = require("../config/db");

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
                u.phone,
                u.company_id,
                u.status,
                u.email_verified,
                u.created_at,
                r.role_name
             FROM users u
             JOIN roles r ON u.role_id = r.id
             WHERE r.role_name IN ('candidate', 'hr')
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
             WHERE id = $2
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
    getAllUsers,
    updateUserStatus,
    getAllCompanies,
    createCompany
};
