const { logger } = require('../utils/logger');

/**
 * Global error handler middleware
 * Standardizes all error responses across the gateway
 */
function errorHandler(err, req, res, next) {
    // Log error with trace context
    logger.error('Request error', {
        error: err.message,
        stack: err.stack,
        traceId: req.traceId,
        path: req.path,
        method: req.method
    });

    // Determine status code
    const statusCode = err.statusCode || err.status || 500;

    // Determine error code
    const errorCode = err.code || (statusCode === 500 ? 'INTERNAL_SERVER_ERROR' : 'REQUEST_ERROR');

    // Send standardized error response
    res.status(statusCode).json({
        error: {
            code: errorCode,
            message: err.message || 'An unexpected error occurred',
            traceId: req.traceId,
            timestamp: new Date().toISOString(),
            ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
        }
    });
}

module.exports = { errorHandler };
