
const pool = require("../config/db");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const { normalizeUsername } = require('../utils/username');

// ==========================================
// CANDIDATE REGISTRATION
// ==========================================

const register = async (req, res) => {
    let client;

    try {
        const {
            name: providedName,
            fullName: providedFullName,
            username: providedUsername,
            role = 'candidate',
            email,
            password
        } = req.body;

        const name = providedName ?? providedFullName;
        if (typeof role !== 'string' || role.toLowerCase() !== 'candidate') {
            return res.status(403).json({ message: 'HR accounts require an invitation. Admin accounts must be created in Admin Console.' });
        }

        // 1. Validate required fields
        if (!name || !email || !password) {
            return res.status(400).json({
                success: false,
                message: "Please provide name, email and password"
            });
        }

        // 2. Validate input types
        if (
            typeof name !== "string" ||
            typeof email !== "string" ||
            typeof password !== "string"
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid input format"
            });
        }

        const fullName = name.trim();
        const username = normalizeUsername(providedUsername);
        const normalizedEmail = email.trim().toLowerCase();

        if (!username) return res.status(400).json({ message: 'Username must contain 3 to 30 letters, numbers or underscores.' });

        if (!fullName || fullName.length > 150) {
            return res.status(400).json({
                success: false,
                message: "Name must be between 1 and 150 characters"
            });
        }

        if (normalizedEmail.length > 150) {
            return res.status(400).json({
                success: false,
                message: "Email must not exceed 150 characters"
            });
        }

        // 3. Validate email
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

        if (!emailRegex.test(normalizedEmail)) {
            return res.status(400).json({
                success: false,
                message: "Please provide a valid email address"
            });
        }

        // 4. Validate password
        const passwordBytes = Buffer.byteLength(password, "utf8");

        if (passwordBytes < 8 || passwordBytes > 72) {
            return res.status(400).json({
                success: false,
                message: "Password must be between 8 and 72 bytes"
            });
        }

        // 5. Check whether email already exists
        const existingUser = await pool.query(
            "SELECT id FROM users WHERE email = $1",
            [normalizedEmail]
        );

        if (existingUser.rows.length > 0) {
            return res.status(409).json({
                success: false,
                message: "Email already registered"
            });
        }
        const invitation = await pool.query(
            "SELECT 1 FROM hr_invitations WHERE LOWER(invited_email)=$1 AND status='pending' AND expires_at>NOW() LIMIT 1",
            [normalizedEmail]
        );
        if (invitation.rowCount) return res.status(409).json({ message: 'This email has a pending HR invitation. Use the invitation to create the HR account.' });

        // 6. Find Candidate role automatically
        const roleResult = await pool.query(
            "SELECT id FROM roles WHERE role_name = $1",
            ["candidate"]
        );

        if (roleResult.rows.length === 0) {
            return res.status(500).json({
                success: false,
                message: "Candidate role is not configured"
            });
        }

        const candidateRoleId = roleResult.rows[0].id;

        // 7. Hash password
        const passwordHash = await bcrypt.hash(password, 10);

        // 8. Start database transaction
        client = await pool.connect();

        await client.query("BEGIN");

        // 9. Insert candidate into users table
        const userResult = await client.query(
            `INSERT INTO users
                (role_id, full_name, email, password_hash, username, status)
             VALUES ($1, $2, $3, $4, $5, 'active')
             RETURNING
                id, full_name, email, username, role_id,
                status, email_verified, created_at`,
            [
                candidateRoleId,
                fullName,
                normalizedEmail,
                passwordHash,
                username
            ]
        );

        const newUser = userResult.rows[0];

        // 10. Create candidate profile
        await client.query(
            `INSERT INTO candidate_profiles (user_id)
             VALUES ($1)`,
            [newUser.id]
        );

        // 11. Save both inserts together
        await client.query("COMMIT");

        return res.status(201).json({
            success: true,
            message: "Candidate registered successfully",
            user: newUser
        });

    } catch (error) {
        // Undo database changes if anything fails
        if (client) {
            try {
                await client.query("ROLLBACK");
            } catch (rollbackError) {
                console.error("Rollback error:", rollbackError);
            }
        }

        console.error("Registration error:", error);

        if (error.code === "23505") {
            return res.status(409).json({
                success: false,
                message: error.constraint === 'users_username_key' ? 'Username already taken' : 'Email already registered'
            });
        }

        return res.status(500).json({
            success: false,
            message: "Server error during registration"
        });

    } finally {
        if (client) {
            client.release();
        }
    }
};


// ==========================================
// USER LOGIN
// ==========================================


const login = async (req, res) => {
    try {
        const { email, username, password } = req.body;
        const identifier = req.body.identifier || username || email;

        // 1. Validate input
        if (!identifier || !password) {
            return res.status(400).json({
                success: false,
                message: "Please provide username or email and password"
            });
        }

        if (typeof identifier !== "string" || typeof password !== "string") {
            return res.status(400).json({
                success: false,
                message: "Invalid input format"
            });
        }

        const normalizedIdentifier = identifier.trim().toLowerCase();

        // 2. Check JWT configuration
        if (!process.env.JWT_SECRET) {
            console.error("JWT_SECRET is not configured");

            return res.status(500).json({
                success: false,
                message: "Authentication service is not configured"
            });
        }

        // 3. Find user and role
        const result = await pool.query(
            `SELECT
                u.id,
                u.full_name,
                u.email,
                u.username,
                u.password_hash,
                u.role_id,
                u.company_id,
                u.status,
                u.email_verified,
                u.session_version,
                r.role_name
             FROM users u
             JOIN roles r ON u.role_id = r.id
             WHERE LOWER(u.email) = $1 OR u.username = $1`,
            [normalizedIdentifier]
        );

        if (result.rows.length === 0) {
            return res.status(401).json({
                success: false,
                message: "Invalid username, email or password"
            });
        }

        const user = result.rows[0];

        // 4. Verify password
        const isPasswordValid = await bcrypt.compare(
            password,
            user.password_hash
        );

        if (!isPasswordValid) {
            return res.status(401).json({
                success: false,
                message: "Invalid username, email or password"
            });
        }

        // 5. Check account status
        if (user.status === "pending") {
            return res.status(403).json({
                success: false,
                message: "Your account is pending activation"
            });
        }

        if (user.status === "suspended") {
            return res.status(403).json({
                success: false,
                message: "Your account has been suspended"
            });
        }

        if (user.status !== "active") {
            return res.status(403).json({
                success: false,
                message: "Your account cannot log in"
            });
        }

        // 6. Generate JWT token
        const token = jwt.sign(
            {
                role: user.role_name,
                companyId: user.company_id,
                sv: user.session_version
            },
            process.env.JWT_SECRET,
            {
                subject: String(user.id),
                expiresIn: process.env.JWT_EXPIRES_IN || "1d"
            }
        );

        // 7. Return safe user details
        return res.status(200).json({
            success: true,
            message: "Login successful",
            token,
            user: {
                id: user.id,
                name: user.full_name,
                full_name: user.full_name,
                email: user.email,
                username: user.username,
                role: user.role_name,
                company_id: user.company_id,
                status: user.status,
                email_verified: user.email_verified
            }
        });

    } catch (error) {
        console.error("Login error:", error);

        return res.status(500).json({
            success: false,
            message: "Server error during login"
        });
    }
};

const updateUsername = async (req, res) => {
    const username = normalizeUsername(req.body?.username);
    if (!username) return res.status(400).json({ message: 'Username must contain 3 to 30 letters, numbers or underscores.' });
    try {
        await pool.query('UPDATE users SET username=$1, updated_at=NOW() WHERE id=$2', [username, req.user.id]);
        return res.json({ username });
    } catch (error) {
        if (error.code === '23505') return res.status(409).json({ message: 'Username already taken' });
        console.error('Update username error:', error.message);
        return res.status(500).json({ message: 'Failed to update username' });
    }
};

const listCandidates = async (req, res) => {
    try {
        const result = await pool.query(
            `SELECT u.id, u.full_name AS name, u.email, u.status,
                    cp.skills, cp.education, cp.experience_years, cp.current_location
             FROM users u
             JOIN roles r ON r.id=u.role_id
             JOIN candidate_profiles cp ON cp.user_id=u.id
             WHERE r.role_name='candidate' AND u.deleted_at IS NULL
               AND ($1::text <> 'hr' OR EXISTS (
                    SELECT 1 FROM applications a JOIN jobs j ON j.id=a.job_id
                    WHERE a.candidate_profile_id=cp.id AND j.company_id=$2
               ))
             ORDER BY u.created_at DESC`,
            [req.user.role, req.user.companyId]
        );
        return res.json({ candidates: result.rows });
    } catch (error) {
        console.error('List candidates error:', error);
        return res.status(500).json({ error: 'Failed to load candidates.' });
    }
};

const getCandidateProfile = async (req, res) => {
    try {
        const result = await pool.query(
            `SELECT u.full_name AS name, u.email, cp.education, cp.skills,
                    cp.experience_years, cp.current_location, cp.portfolio_url, cp.linkedin_url
             FROM candidate_profiles cp JOIN users u ON u.id=cp.user_id
             WHERE cp.user_id=$1`, [req.user.id]
        );
        if (!result.rowCount) return res.status(404).json({ error: 'Candidate profile not found.' });
        return res.json({ profile: result.rows[0] });
    } catch (error) {
        console.error('Get candidate profile error:', error);
        return res.status(500).json({ error: 'Failed to load candidate profile.' });
    }
};

const updateCandidateProfile = async (req, res) => {
    const fullName = String(req.body?.name || '').trim();
    const experience = req.body?.experience_years === '' || req.body?.experience_years == null
        ? null : Number(req.body.experience_years);
    if (!fullName || fullName.length > 150 || (experience !== null && (!Number.isFinite(experience) || experience < 0 || experience > 80))) {
        return res.status(400).json({ error: 'Enter a valid name and a non-negative experience value.' });
    }
    try {
        const client = await pool.connect();
        try {
            await client.query('BEGIN');
            await client.query('UPDATE users SET full_name=$1, updated_at=NOW() WHERE id=$2', [fullName, req.user.id]);
            const result = await client.query(
                `UPDATE candidate_profiles SET education=$1, skills=$2, experience_years=$3,
                 current_location=$4, portfolio_url=$5, linkedin_url=$6, updated_at=NOW()
                 WHERE user_id=$7
                 RETURNING education, skills, experience_years, current_location, portfolio_url, linkedin_url`,
                [req.body.education || null, req.body.skills || null, experience,
                 req.body.current_location || null, req.body.portfolio_url || null,
                 req.body.linkedin_url || null, req.user.id]
            );
            await client.query('COMMIT');
            return res.json({ profile: { name: fullName, email: req.user.email, ...result.rows[0] } });
        } catch (error) {
            await client.query('ROLLBACK');
            throw error;
        } finally {
            client.release();
        }
    } catch (error) {
        console.error('Update candidate profile error:', error);
        return res.status(500).json({ error: 'Failed to save candidate profile.' });
    }
};


// ==========================================
// EXPORT CONTROLLERS
// ==========================================

module.exports = {
    register,
    login,
    listCandidates,
    getCandidateProfile,
    updateCandidateProfile,
    updateUsername
};
