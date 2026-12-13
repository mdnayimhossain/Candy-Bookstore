export const notFound = (req, res, next) => {
    res.status(404).json({
        success: false,
        message: `Route not found: ${req.method} ${req.originalUrl}`
    });
};

export const errorHandler = (err, req, res, next) => {
    let statusCode =
        err.statusCode ||
        err.status ||
        (res.statusCode && res.statusCode !== 200 ? res.statusCode : 500);
    let message = err.message || "Internal Server Error";

    if (err.name === "CastError") {
        statusCode = 400;
        message = `Invalid ${err.path}: ${err.value}`;
    } else if (err.name === "ValidationError") {
        statusCode = 400;
        message = Object.values(err.errors)
            .map((e) => e.message)
            .join(", ");
    } else if (err.code === 11000) {
        statusCode = 409;
        const field = Object.keys(err.keyValue || {})[0] || "Field";
        message = `${field} already exists`;
    } else if (err.name === "JsonWebTokenError") {
        statusCode = 401;
        message = "Not authorized, invalid token";
    } else if (err.name === "TokenExpiredError") {
        statusCode = 401;
        message = "Not authorized, token expired";
    }

    if (statusCode >= 500) {
        console.error(err);
    }

    res.status(statusCode).json({
        success: false,
        message
    });
};
