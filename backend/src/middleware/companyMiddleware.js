
const requireCompanyAccess = (req, res, next) => {
    // Only HR users can use this middleware
    if (!req.user || req.user.role !== "hr") {
        return res.status(403).json({
            success: false,
            message: "Only HR users can access this resource"
        });
    }

    // Every HR user must belong to a company
    if (!req.user.companyId) {
        return res.status(403).json({
            success: false,
            message: "No company is associated with your account"
        });
    }

    // Store the authenticated user's company ID
    // Controllers must use this value in their database queries
    req.companyId = req.user.companyId;

    next();
};

module.exports = requireCompanyAccess;
