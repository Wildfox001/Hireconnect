
const pool = require("../config/db");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");

// ==========================================
// CANDIDATE REGISTRATION
// ==========================================

const register = async (req, res) => {
    let client;

    try {
        const {
            name: providedName,
            fullName: providedFullName,
            email,
            password
        } = req.body;

        const name = providedName ?? providedFullName;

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
        const normalizedEmail = email.trim().toLowerCase();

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
        // status and email_verified use database defaults
        const userResult = await client.query(
            `INSERT INTO users
                (role_id, full_name, email, password_hash)
             VALUES ($1, $2, $3, $4)
             RETURNING
                id, full_name, email, role_id,
                status, email_verified, created_at`,
            [
                candidateRoleId,
                fullName,
                normalizedEmail,
                passwordHash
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
                message: "Email already registered"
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
        const { email, password } = req.body;

        // 1. Validate input
        if (!email || !password) {
            return res.status(400).json({
                success: false,
                message: "Please provide email and password"
            });
        }

        if (typeof email !== "string" || typeof password !== "string") {
            return res.status(400).json({
                success: false,
                message: "Invalid input format"
            });
        }

        const normalizedEmail = email.trim().toLowerCase();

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
                u.password_hash,
                u.role_id,
                u.company_id,
                u.status,
                u.email_verified,
                r.role_name
             FROM users u
             JOIN roles r ON u.role_id = r.id
             WHERE u.email = $1`,
            [normalizedEmail]
        );

        if (result.rows.length === 0) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password"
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
                message: "Invalid email or password"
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
                companyId: user.company_id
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
                full_name: user.full_name,
                email: user.email,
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


// ==========================================
// EXPORT CONTROLLERS
// ==========================================

module.exports = {
    register,
    login
};
