
const { rateLimit } = require("express-rate-limit");

const authLimiter = rateLimit({
    // Local development can be used continuously. Production always limits attempts.
    skip: () => process.env.NODE_ENV !== 'production' && process.env.AUTH_RATE_LIMIT_ENABLED !== 'true',
    windowMs: 15 * 60 * 1000, // 15 minutes
    limit: 10, // Maximum 10 requests per window
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: {
        success: false,
        message: "Too many authentication attempts. Please try again after 15 minutes."
    }
});

module.exports = { authLimiter };
