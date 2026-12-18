
require("dotenv").config();

const readline = require("readline");
const bcrypt = require("bcrypt");
const pool = require("../config/db");
const { normalizeUsername } = require('../utils/username');

const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
});

const ask = (question) =>
    new Promise((resolve) => rl.question(question, resolve));

const createAdmin = async () => {
    try {
        console.log("\n===== HireConnect First Admin Setup =====\n");

        // 1. Collect Admin details
        const fullName = (await ask("Enter Admin full name: ")).trim();
        const email = (await ask("Enter Admin email: ")).trim().toLowerCase();
        const username = normalizeUsername(await ask('Enter Admin username (3-30 letters, numbers or underscores): '));
        const password = await ask("Enter Admin password: ");

        // 2. Validate details
        if (!fullName || !email || !password || !username) {
            throw new Error("All fields are required");
        }

        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            throw new Error("Please enter a valid email");
        }

        if (fullName.length > 150) {
            throw new Error("Admin full name must not exceed 150 characters");
        }

        if (email.length > 150) {
            throw new Error("Admin email must not exceed 150 characters");
        }

        const passwordBytes = Buffer.byteLength(password, "utf8");

        if (passwordBytes < 8 || passwordBytes > 72) {
            throw new Error("Password must be between 8 and 72 bytes");
        }

        if (!/[A-Z]/.test(password) || !/[a-z]/.test(password) || !/[0-9]/.test(password)) {
            throw new Error("Password must contain uppercase, lowercase and numeric characters");
        }

        // 3. Check whether an Admin already exists
        const adminRole = await pool.query(
            "SELECT id FROM roles WHERE role_name = $1",
            ["admin"]
        );

        if (adminRole.rows.length === 0) {
            throw new Error("Admin role not found in database");
        }

        const roleId = adminRole.rows[0].id;

        const existingAdmin = await pool.query(
            "SELECT id FROM users WHERE role_id = $1 LIMIT 1",
            [roleId]
        );

        if (existingAdmin.rows.length > 0) {
            throw new Error(
                "An Admin already exists. First Admin setup cannot be repeated."
            );
        }

        // 4. Check whether email is already used
        const existingUser = await pool.query(
            "SELECT id FROM users WHERE email = $1",
            [email]
        );

        if (existingUser.rows.length > 0) {
            throw new Error("This email is already registered");
        }

        // 5. Hash password
        const passwordHash = await bcrypt.hash(password, 12);

        // 6. Create active Admin
        const result = await pool.query(
            `INSERT INTO users
                (role_id, company_id, full_name, email, username,
                 password_hash, status, email_verified)
             VALUES ($1, NULL, $2, $3, $4, $5, 'active', TRUE)
             RETURNING id, full_name, email, username, role_id, status`,
            [roleId, fullName, email, username, passwordHash]
        );

        console.log("\nAdmin account created successfully!");
        console.log(result.rows[0]);

    } catch (error) {
        console.error("\nAdmin setup failed:", error.message);
        process.exitCode = 1;

    } finally {
        rl.close();
        await pool.end();
    }
};

createAdmin();
