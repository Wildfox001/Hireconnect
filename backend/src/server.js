
require("dotenv").config();
const validateEnv = require("./config/validateEnv");

validateEnv();

const express = require("express");
const cors = require("cors");
const pool = require("./config/db");
const authRoutes = require("./routes/authRoutes");
const adminRoutes = require("./routes/adminRoutes");
const hrRoutes = require("./routes/hrRoutes");
const validateRequest = require("./middleware/validateRequest");
const { notFound, errorHandler } = require("./middleware/errorMiddleware");

const app = express();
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

        server = app.listen(PORT, () => {
            console.log(`HireConnect server running on port ${PORT}`);
            console.log("Database connection verified successfully");
        });
    } catch (error) {
        console.error("Unable to connect to PostgreSQL:", error.message);
        process.exit(1);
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

startServer();
