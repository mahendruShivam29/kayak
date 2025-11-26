const jwt = require('jsonwebtoken');
const { logger } = require('../utils/logger');

/*
 * JWT Authentication Middleware
 * Validates JWT tokens and attaches user info to request
 * Optional: Some routes (like /login, /register) should skip this
 */
function authenticateToken(req, res, next) {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN

    if (!token) {
        return res.status(401).json({
            error: {
                code: 'UNAUTHORIZED',
                message: 'Access token required',
                traceId: req.traceId,
                timestamp: new Date().toISOString()
            }
        });
    }

    jwt.verify(token, process.env.JWT_SECRET, (err, user) => {
        if (err) {
            logger.warn('Invalid token', { traceId: req.traceId, error: err.message });
            return res.status(403).json({
                error: {
                    code: 'FORBIDDEN',
                    message: 'Invalid or expired token',
                    traceId: req.traceId,
                    timestamp: new Date().toISOString()
                }
            });
        }

        // Attach user info to request
        req.user = user;
        next();
    });
}

/**
 * Optional authentication - doesn't fail if no token
 * Useful for endpoints that work differently for authenticated vs anonymous users
 */
function optionalAuth(req, res, next) {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) {
        req.user = null;
        return next();
    }

    jwt.verify(token, process.env.JWT_SECRET, (err, user) => {
        if (err) {
            req.user = null;
        } else {
            req.user = user;
        }
        next();
    });
}

module.exports = { authenticateToken, optionalAuth };
