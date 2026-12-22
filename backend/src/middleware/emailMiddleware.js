
const validateEmail = (req, res, next) => {
    const { email } = req.body || {};

    if (typeof email !== "string" || !email.trim()) {
        return res.status(400).json({
            success: false,
            message: "Email is required"
        });
    }

    const normalizedEmail = email.trim().toLowerCase();

    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailPattern.test(normalizedEmail)) {
        return res.status(400).json({
            success: false,
            message: "Please provide a valid email address"
        });
    }

    req.body.email = normalizedEmail;

    next();
};

module.exports = validateEmail;
