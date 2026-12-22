
const validateRequest = (req, res, next) => {
    // Resume uploads use multipart/form-data and are validated by Multer.
    if (req.is("multipart/form-data")) return next();

    if (!req.is("application/json")) {
        return res.status(415).json({
            success: false,
            message: "Content-Type must be application/json"
        });
    }

    if (!req.body || typeof req.body !== "object" || Array.isArray(req.body)) {
        return res.status(400).json({
            success: false,
            message: "Invalid request body"
        });
    }

    next();
};

module.exports = validateRequest;
