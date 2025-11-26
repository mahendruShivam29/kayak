const { v4: uuidv4 } = require('uuid');

/**
 * Middleware to generate and propagate distributed traceId
 * Maps to professor's concept of tracing user journeys across services
 */
function traceMiddleware(req, res, next) {
    // Check if traceId already exists in header (from external source)
    const existingTraceId = req.headers['x-trace-id'];

    // Generate new traceId if not provided
    const traceId = existingTraceId || uuidv4();

    // Attach to request object for easy access in handlers
    req.traceId = traceId;

    // Set response header so client can track the request
    res.setHeader('X-Trace-Id', traceId);

    next();
}

module.exports = { traceMiddleware };
