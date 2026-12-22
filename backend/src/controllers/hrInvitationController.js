
const crypto = require("crypto");
const pool = require("../config/db");
const { normalizeUsername } = require('../utils/username');

// Admin creates an HR invitation
const createHrInvitation = async (req, res) => {
    const { companyId, email } = req.body;

    if (!companyId || !email) {
        return res.status(400).json({
            success: false,
            message: "Company ID and email are required"
        });
    }

    const normalizedEmail = email.trim().toLowerCase();

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
        return res.status(400).json({
            success: false,
            message: "Please provide a valid email address"
        });
    }

    if (!Number.isInteger(Number(companyId)) || Number(companyId) <= 0) {
        return res.status(400).json({
            success: false,
            message: "Invalid company ID"
        });
    }

    const client = await pool.connect();

    try {
        await client.query("BEGIN");

        // Check whether the company exists
        const companyResult = await client.query(
            "SELECT id, company_name FROM companies WHERE id = $1",
            [Number(companyId)]
        );

        if (companyResult.rows.length === 0) {
            await client.query("ROLLBACK");
            return res.status(404).json({
                success: false,
                message: "Company not found"
            });
        }

        // Check whether this email already has an account
        const userResult = await client.query(
            "SELECT id FROM users WHERE LOWER(email) = $1",
            [normalizedEmail]
        );

        if (userResult.rows.length > 0) {
            await client.query("ROLLBACK");
            return res.status(409).json({
                success: false,
                message: "An account with this email already exists"
            });
        }

        // Revoke any previous pending invitation for this email
        await client.query(
            `UPDATE hr_invitations
             SET status = 'revoked', revoked_at = NOW()
             WHERE LOWER(invited_email) = $1
             AND status = 'pending'`,
            [normalizedEmail]
        );

        // Generate a secure invitation token
        const rawToken = crypto.randomBytes(32).toString("hex");

        // Store only the SHA-256 hash, never the raw token
        const tokenHash = crypto
            .createHash("sha256")
            .update(rawToken)
            .digest("hex");

        // Invitation expires after 48 hours
        const invitationResult = await client.query(
            `INSERT INTO hr_invitations
                (company_id, invited_email, invited_by, token_hash, expires_at)
             VALUES ($1, $2, $3, $4, NOW() + INTERVAL '48 hours')
             RETURNING id, invited_email, company_id, expires_at`,
            [
                Number(companyId),
                normalizedEmail,
                req.user.id,
                tokenHash
            ]
        );

        await client.query("COMMIT");

        const frontendUrl = process.env.FRONTEND_URL || "http://localhost:5173";

        const inviteUrl =
            `${frontendUrl}/hr-setup?token=${rawToken}`;

        return res.status(201).json({
            success: true,
            message: "HR invitation created successfully",
            invitation: invitationResult.rows[0],
            inviteUrl
        });

    } catch (error) {
        await client.query("ROLLBACK");
        console.error("Create HR invitation error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to create HR invitation"
        });

    } finally {
        client.release();
    }
};


const bcrypt = require("bcrypt");

const acceptHrInvitation = async (req, res) => {
    const { token, fullName, email, password } = req.body;
    const username = normalizeUsername(req.body.username);
    if (!username) return res.status(400).json({ message: 'Username must contain 3 to 30 letters, numbers or underscores.' });

    if (
        typeof token !== "string" ||
        typeof fullName !== "string" ||
        typeof password !== "string"
    ) {
        return res.status(400).json({
            success: false,
            message: "Token, full name and password are required"
        });
    }

    const trimmedFullName = fullName.trim();

    if (!trimmedFullName || trimmedFullName.length > 150) {
        return res.status(400).json({
            success: false,
            message: "Full name must be between 1 and 150 characters"
        });
    }

    if (!/^[a-f0-9]{64}$/i.test(token)) {
        return res.status(400).json({
            success: false,
            message: "Invalid invitation token"
        });
    }

    const passwordBytes = Buffer.byteLength(password, "utf8");

    if (passwordBytes < 8 || passwordBytes > 72) {
        return res.status(400).json({
            success: false,
            message: "Password must be between 8 and 72 bytes"
        });
    }

    const client = await pool.connect();

    try {
        await client.query("BEGIN");

        const tokenHash = crypto
            .createHash("sha256")
            .update(token)
            .digest("hex");

        // Lock invitation so it cannot be accepted twice
        const invitationResult = await client.query(
            `SELECT *
             FROM hr_invitations
             WHERE token_hash = $1
             FOR UPDATE`,
            [tokenHash]
        );

        if (invitationResult.rows.length === 0) {
            await client.query("ROLLBACK");
            return res.status(400).json({
                success: false,
                message: "Invalid invitation token"
            });
        }

        const invitation = invitationResult.rows[0];

        if (typeof email !== 'string' || email.trim().toLowerCase() !== invitation.invited_email.toLowerCase()) {
            await client.query('ROLLBACK');
            return res.status(400).json({ message: 'Enter the email address that received this HR invitation.' });
        }

        if (invitation.status !== "pending") {
            await client.query("ROLLBACK");
            return res.status(400).json({
                success: false,
                message: "This invitation is no longer valid"
            });
        }

        if (new Date(invitation.expires_at) <= new Date()) {
            await client.query(
                `UPDATE hr_invitations
                 SET status = 'expired'
                 WHERE id = $1`,
                [invitation.id]
            );

            await client.query("COMMIT");

            return res.status(410).json({
                success: false,
                message: "Invitation has expired"
            });
        }

        const existingUser = await client.query(
            "SELECT id FROM users WHERE LOWER(email) = $1",
            [invitation.invited_email.toLowerCase()]
        );

        if (existingUser.rows.length > 0) {
            await client.query("ROLLBACK");
            return res.status(409).json({
                success: false,
                message: "An account with this email already exists"
            });
        }

        const roleResult = await client.query(
            "SELECT id FROM roles WHERE role_name = 'hr'"
        );

        if (roleResult.rows.length === 0) {
            throw new Error("HR role not found in roles table");
        }

        const passwordHash = await bcrypt.hash(password, 12);

        const userResult = await client.query(
            `INSERT INTO users
                (role_id, company_id, full_name, email, username,
                 password_hash, status, email_verified)
             VALUES ($1, $2, $3, $4, $5, $6, 'active', TRUE)
             RETURNING id, full_name, email, username, role_id, company_id, status`,
            [
                roleResult.rows[0].id,
                invitation.company_id,
                trimmedFullName,
                invitation.invited_email,
                username,
                passwordHash
            ]
        );

        await client.query(
            `UPDATE hr_invitations
             SET status = 'accepted', accepted_at = NOW()
             WHERE id = $1`,
            [invitation.id]
        );

        await client.query("COMMIT");

        return res.status(201).json({
            success: true,
            message: "HR account created successfully. You can now log in.",
            user: userResult.rows[0]
        });

    } catch (error) {
        await client.query("ROLLBACK");
        if (error.code === '23505' && error.constraint === 'users_username_key') {
            return res.status(409).json({ message: 'Username already taken' });
        }
        console.error("Accept HR invitation error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to accept HR invitation"
        });

    } finally {
        client.release();
    }
};


// Admin views all HR invitations
const getHrInvitations = async (req, res) => {
    try {
        const result = await pool.query(
            `SELECT
                i.id,
                i.invited_email,
                i.company_id,
                c.company_name,
                i.status,
                i.expires_at,
                i.accepted_at,
                i.created_at
             FROM hr_invitations i
             JOIN companies c ON i.company_id = c.id
             ORDER BY i.created_at DESC`
        );

        return res.status(200).json({
            success: true,
            count: result.rows.length,
            invitations: result.rows
        });

    } catch (error) {
        console.error("Get HR invitations error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch HR invitations"
        });
    }
};


// Admin revokes a pending HR invitation
const revokeHrInvitation = async (req, res) => {
    const { id } = req.params;

    if (!/^\d+$/.test(id) || Number(id) <= 0) {
        return res.status(400).json({
            success: false,
            message: "Invalid invitation ID"
        });
    }

    try {
        const result = await pool.query(
            `UPDATE hr_invitations
             SET status = 'revoked', revoked_at = NOW()
             WHERE id = $1 AND status = 'pending'
             RETURNING id, invited_email, status`,
            [Number(id)]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Pending invitation not found"
            });
        }

        return res.status(200).json({
            success: true,
            message: "HR invitation revoked successfully",
            invitation: result.rows[0]
        });

    } catch (error) {
        console.error("Revoke HR invitation error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to revoke HR invitation"
        });
    }
};

module.exports = {
    createHrInvitation,
    acceptHrInvitation,
    getHrInvitations,
    revokeHrInvitation
};
