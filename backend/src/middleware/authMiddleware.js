
const jwt = require("jsonwebtoken");
const pool = require("../config/db");

const authenticateToken = async (req, res, next) => {
    try {
        // 1. Check Authorization header
        const authHeader = req.headers.authorization;

        const bearerMatch = authHeader && authHeader.match(/^Bearer\s+(\S+)$/i);

        if (!bearerMatch) {
            return res.status(401).json({
                success: false,
                message: "Access denied. Authentication token required."
            });
        }

        // 2. Extract JWT
        const token = bearerMatch[1];

        // 3. Verify JWT
        const decoded = jwt.verify(
            token,
            process.env.JWT_SECRET
        );

        // The JWT subject must be a valid positive database user ID. Reject
        // malformed subjects before they reach PostgreSQL, so bad tokens are
        // treated as authentication failures rather than server errors.
        if (
            typeof decoded.sub !== "string" ||
            !/^\d+$/.test(decoded.sub) ||
            !Number.isSafeInteger(Number(decoded.sub)) ||
            Number(decoded.sub) <= 0
        ) {
            return res.status(401).json({
                success: false,
                message: "Invalid authentication token."
            });
        }

        const userId = Number(decoded.sub);

        // 4. Fetch latest user information from database
        const result = await pool.query(
            `SELECT
                u.id,
                u.full_name,
                u.username,
                u.email,
                u.role_id,
                u.company_id,
                u.status,
                u.session_version,
                u.deleted_at,
                r.role_name
             FROM users u
             JOIN roles r ON u.role_id = r.id
             WHERE u.id = $1`,
            [userId]
        );

        if (result.rows.length === 0) {
            return res.status(401).json({
                success: false,
                message: "User account not found"
            });
        }

        const user = result.rows[0];

        // 5. Check current account status
        if (user.deleted_at || (decoded.sv ?? 0) !== user.session_version) {
            return res.status(401).json({ message: "Session ended. Please sign in again." });
        }
        if (user.status !== "active") {
            return res.status(403).json({
                success: false,
                message: "Your account is not active"
            });
        }

        // 6. Attach current database information
        req.user = {
            id: user.id,
            name: user.full_name,
            username: user.username,
            email: user.email,
            role: user.role_name,
            companyId: user.company_id
        };

        // 7. Continue
        // Record successful authenticated changes without storing request bodies or tokens.
        if (["POST", "PUT", "PATCH", "DELETE"].includes(req.method)) {
            const actorId = req.user.id;
            const resourcePath = req.originalUrl.split("?")[0];
            const action = req.method;
            res.once("finish", () => {
                if (res.statusCode < 200 || res.statusCode >= 300) return;
                pool.query(
                    "INSERT INTO audit_events (actor_id, action, resource_path) VALUES ($1, $2, $3)",
                    [actorId, action, resourcePath]
                ).catch((error) => console.error("Audit event could not be recorded:", error.message));
            });
        }
        next();

    } catch (error) {
        if (error.name === "TokenExpiredError") {
            return res.status(401).json({
                success: false,
                message: "Session expired. Please log in again."
            });
        }

        if (error.name === "JsonWebTokenError") {
            return res.status(401).json({
                success: false,
                message: "Invalid authentication token."
            });
        }

        console.error("Authentication error:", error);

        return res.status(500).json({
            success: false,
            message: "Authentication error"
        });
    }
};

module.exports = authenticateToken;
