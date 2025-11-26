const axios = require('axios');
const { logger } = require('./logger');

/**
 * Creates a proxy router for forwarding requests to backend services
 * Propagates traceId and authentication headers
 * 
 * @param {string} baseURL - Target service base URL
 * @param {string} pathPrefix - Path prefix to prepend to proxied requests
 * @returns {Function} Express router middleware
 */
function createProxyRouter(baseURL, pathPrefix = '') {
    return async (req, res, next) => {
        try {
            // Build target URL
            const targetPath = pathPrefix + req.path;
            const targetURL = `${baseURL}${targetPath}`;

            logger.info('Proxying request', {
                traceId: req.traceId,
                method: req.method,
                originalUrl: req.originalUrl,
                targetURL
            });

            // Prepare headers to forward
            const headers = {
                'Content-Type': req.headers['content-type'] || 'application/json',
                'X-Trace-Id': req.traceId
            };

            // Forward authentication header if present
            if (req.headers['authorization']) {
                headers['Authorization'] = req.headers['authorization'];
            }

            // Forward user context if available (from auth middleware)
            if (req.user) {
                headers['X-User-Id'] = req.user.userId;
                headers['X-User-Role'] = req.user.role || 'user';
            }

            // Make request to backend service
            const response = await axios({
                method: req.method,
                url: targetURL,
                params: req.query,
                data: req.body,
                headers,
                timeout: parseInt(process.env.HTTP_TIMEOUT_MS) || 5000,
                validateStatus: () => true // Don't throw on non-2xx status
            });

            // Forward response headers
            if (response.headers['content-type']) {
                res.setHeader('Content-Type', response.headers['content-type']);
            }

            // Send response
            res.status(response.status).json(response.data);

        } catch (error) {
            logger.error('Proxy request failed', {
                traceId: req.traceId,
                error: error.message,
                targetService: baseURL
            });

            // Check if it's a network/timeout error
            if (error.code === 'ECONNREFUSED' || error.code === 'ETIMEDOUT') {
                return res.status(503).json({
                    error: {
                        code: 'SERVICE_UNAVAILABLE',
                        message: `Backend service temporarily unavailable: ${baseURL}`,
                        traceId: req.traceId,
                        timestamp: new Date().toISOString()
                    }
                });
            }

            // Pass to error handler
            next(error);
        }
    };
}

module.exports = { createProxyRouter };
