
require("dotenv").config();
const validateEnv = require("./config/validateEnv");

validateEnv();

const express = require("express");
const cors = require("cors");
const pool = require("./config/db");
const authRoutes = require("./routes/authRoutes");
const adminRoutes = require("./routes/adminRoutes");
const hrRoutes = require("./routes/hrRoutes");
const jobsRoutes = require("./routes/job.routes");
const applicationsRoutes = require("./routes/application.routes");
const resumesRoutes = require("./routes/resume.routes");
const analyticsRoutes = require("./routes/analytics.routes");
const interviewRoutes = require("./routes/interview.routes");
const offerRoutes = require("./routes/offer.routes");
const validateRequest = require("./middleware/validateRequest");
const { notFound, errorHandler } = require("./middleware/errorMiddleware");

const app = express();
if (process.env.VERCEL) app.set('trust proxy', 1);
const helmet = require("helmet");

app.use(helmet());

app.use(cors({
    origin: process.env.FRONTEND_URL || "http://localhost:5173",
    credentials: true
}));

app.use(express.json({ limit: "10kb" }));

// Validate request bodies for methods that send data
app.use((req, res, next) => {
    if (!["POST", "PUT", "PATCH"].includes(req.method)) {
        return next();
    }

    validateRequest(req, res, next);
});

app.use("/api/admin", adminRoutes);

app.use("/api/hr", hrRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/jobs", jobsRoutes);
app.use("/api/applications", applicationsRoutes);
app.use("/api/resumes", resumesRoutes);
app.use("/api/analytics", analyticsRoutes);
app.use("/api/interviews", interviewRoutes);
app.use("/api/offers", offerRoutes);

app.get("/", (req, res) => {
    res.json({
        message: "HireConnect API is running"
    });
});

app.get("/api/health/db", async (req, res) => {
    try {
        const result = await pool.query(
            "SELECT current_database() AS database"
        );

        res.json({
            message: "Database connected successfully",
            database: result.rows[0].database
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({
            message: "Database connection failed"
        });
    }
});

app.get("/api/health", async (req, res) => {
    try {
        await pool.query("SELECT 1");
        return res.json({ status: "ok", database: "connected", max_resume_mb: process.env.RESUME_STORAGE === 'blob' ? 4 : 5 });
    } catch (error) {
        return res.status(503).json({ status: "error", database: "disconnected" });
    }
});



const PORT = process.env.PORT || 5000;

// Handle unknown routes
app.use(notFound);

// Handle application errors
app.use(errorHandler);

// Start server only after database connection succeeds

let server;

const startServer = async () => {
    try {
        await pool.query("SELECT 1");

        server = app.listen(PORT, process.env.HOST || '127.0.0.1', () => {
            console.log(`HireConnect server running on port ${PORT}`);
            console.log("Database connection verified successfully");
        });
    } catch (error) {
        console.error("Unable to connect to PostgreSQL:", error.message);
        process.exitCode = 1;
    }
};

// Gracefully close server and database connections
const shutdown = async (signal) => {
    console.log(`${signal} received. Shutting down HireConnect...`);

    if (server) {
        server.close(async () => {
            try {
                await pool.end();
                console.log("Server and database connections closed");
                process.exit(0);
            } catch (error) {
                console.error("Shutdown error:", error.message);
                process.exit(1);
            }
        });
    } else {
        await pool.end();
        process.exit(0);
    }
};

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));

if (require.main === module && !process.env.VERCEL) startServer();

module.exports = app;
module.exports.app = app;
module.exports.startServer = startServer;
