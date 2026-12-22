
const { Pool } = require("pg");
require("dotenv").config();

const pool = new Pool(process.env.DATABASE_URL ? {
    connectionString: process.env.DATABASE_URL,
    max: process.env.VERCEL ? 5 : 10,
    connectionTimeoutMillis: 10000,
} : {
    user: process.env.DB_USER,
    host: process.env.DB_HOST,
    database: process.env.DB_NAME,
    password: process.env.DB_PASSWORD,
    port: process.env.DB_PORT,
});

// Log when a new connection is established
pool.on("connect", () => {
    console.log("Connected to PostgreSQL");
});

// Handle unexpected database errors
pool.on("error", (err) => {
    console.error("Unexpected PostgreSQL error:", err.message);
});

module.exports = pool;
