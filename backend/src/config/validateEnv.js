
const requiredVariables = [
    "DB_USER",
    "DB_HOST",
    "DB_NAME",
    "DB_PASSWORD",
    "DB_PORT",
    "JWT_SECRET"
];

const validateEnv = () => {
    const missingVariables = requiredVariables.filter(
        (variable) => !process.env[variable]
    );

    if (missingVariables.length > 0) {
        console.error(
            "Missing environment variables:",
            missingVariables.join(", ")
        );

        process.exit(1);
    }

    if (process.env.JWT_SECRET.length < 32) {
        console.error("JWT_SECRET must be at least 32 characters long.");
        process.exit(1);
    }

    console.log("Environment variables validated successfully");
};

module.exports = validateEnv;
