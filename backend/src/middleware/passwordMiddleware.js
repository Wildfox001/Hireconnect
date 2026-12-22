
const validatePassword = (req, res, next) => {
    const { password } = req.body || {};

    if (typeof password !== "string") {
        return res.status(400).json({
            success: false,
            message: "Password is required"
        });
    }

    const passwordBytes = Buffer.byteLength(password, "utf8");

    if (passwordBytes < 8 || passwordBytes > 72) {
        return res.status(400).json({
            success: false,
            message: "Password must be between 8 and 72 bytes"
        });
    }

    if (!/[A-Z]/.test(password)) {
        return res.status(400).json({
            success: false,
            message: "Password must contain at least one uppercase letter"
        });
    }

    if (!/[a-z]/.test(password)) {
        return res.status(400).json({
            success: false,
            message: "Password must contain at least one lowercase letter"
        });
    }

    if (!/[0-9]/.test(password)) {
        return res.status(400).json({
            success: false,
            message: "Password must contain at least one number"
        });
    }

    next();
};

module.exports = validatePassword;
