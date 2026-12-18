
const pool = require("../config/db");

// Get jobs belonging only to the logged-in HR's company
const getCompanyJobs = async (req, res) => {
    try {
        const result = await pool.query(
            `SELECT
                id,
                company_id,
                job_title,
                description,
                requirements,
                location,
                employment_type,
                salary_min,
                salary_max,
                status,
                created_at
             FROM jobs
             WHERE company_id = $1
             ORDER BY created_at DESC`,
            [req.companyId]
        );

        return res.status(200).json({
            success: true,
            count: result.rows.length,
            jobs: result.rows
        });

    } catch (error) {
        console.error("Get company jobs error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch company jobs"
        });
    }
};

module.exports = {
    getCompanyJobs
};
