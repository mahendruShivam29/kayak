const express = require('express');
const { PrismaClient } = require('@prisma/client');
const { userUpdateSchema } = require('../utils/validation');
const { authMiddleware } = require('../middleware/auth');
const { getUserBookings } = require('../utils/http-client');

const router = express.Router();
const prisma = new PrismaClient();

/**
 * GET /:userId
 * Get user profile by ID
 * Requires authentication
 */
router.get('/:userId', authMiddleware, async (req, res) => {
    try {
        const { userId } = req.params;

        // Authorization check - users can only view their own profile (unless admin)
        if (req.user.userId !== userId && req.user.role !== 'admin') {
            return res.status(403).json({
                error: {
                    code: 'FORBIDDEN',
                    message: 'Access denied'
                }
            });
        }

        // Fetch from database (exclude passwordHash)
        const user = await prisma.user.findUnique({
            where: { userId },
            select: {
                userId: true,
                firstName: true,
                lastName: true,
                email: true,
                address: true,
                city: true,
                state: true,
                zipCode: true,
                phone: true,
                profileImageUrl: true,
                creditCardLast4: true,
                creditCardType: true,
                creditCardExpiry: true,
                role: true,
                createdAt: true,
                updatedAt: true
            }
        });

        if (!user) {
            return res.status(404).json({
                error: {
                    code: 'NOT_FOUND',
                    message: 'User not found'
                }
            });
        }

        res.json(user);

    } catch (error) {
        console.error('Get user error:', error);
        res.status(500).json({
            error: {
                code: 'INTERNAL_SERVER_ERROR',
                message: 'Failed to fetch user'
            }
        });
    }
});

/**
 * PUT /:userId
 * Update user profile (including payment details)
 * Requires authentication
 */
router.put('/:userId', authMiddleware, async (req, res) => {
    try {
        const { userId } = req.params;
        const validatedData = userUpdateSchema.parse(req.body);

        // Authorization check
        if (req.user.userId !== userId && req.user.role !== 'admin') {
            return res.status(403).json({
                error: {
                    code: 'FORBIDDEN',
                    message: 'Access denied'
                }
            });
        }

        // Check if email already taken (if updating email)
        if (validatedData.email) {
            const existingUser = await prisma.user.findUnique({
                where: { email: validatedData.email }
            });

            if (existingUser && existingUser.userId !== userId) {
                return res.status(409).json({
                    error: {
                        code: 'EMAIL_EXISTS',
                        message: 'Email already in use'
                    }
                });
            }
        }

        // Update user
        const updatedUser = await prisma.user.update({
            where: { userId },
            data: validatedData,
            select: {
                userId: true,
                firstName: true,
                lastName: true,
                email: true,
                address: true,
                city: true,
                state: true,
                zipCode: true,
                phone: true,
                profileImageUrl: true,
                creditCardLast4: true,
                creditCardType: true,
                creditCardExpiry: true,
                role: true,
                updatedAt: true
            }
        });

        res.json(updatedUser);

    } catch (error) {
        if (error.name === 'ZodError') {
            return res.status(400).json({
                error: {
                    code: 'VALIDATION_ERROR',
                    message: 'Invalid request data',
                    details: error.errors
                }
            });
        }

        if (error.code === 'P2025') {
            return res.status(404).json({
                error: {
                    code: 'NOT_FOUND',
                    message: 'User not found'
                }
            });
        }

        console.error('Update user error:', error);
        res.status(500).json({
            error: {
                code: 'INTERNAL_SERVER_ERROR',
                message: 'Failed to update user'
            }
        });
    }
});

/**
 * DELETE /:userId
 * Delete user account
 * Requires authentication
 */
router.delete('/:userId', authMiddleware, async (req, res) => {
    try {
        const { userId } = req.params;

        // Authorization check
        if (req.user.userId !== userId && req.user.role !== 'admin') {
            return res.status(403).json({
                error: {
                    code: 'FORBIDDEN',
                    message: 'Access denied'
                }
            });
        }

        // Delete user (will cascade delete reviews)
        await prisma.user.delete({
            where: { userId }
        });

        res.status(204).send();

    } catch (error) {
        if (error.code === 'P2025') {
            return res.status(404).json({
                error: {
                    code: 'NOT_FOUND',
                    message: 'User not found'
                }
            });
        }

        console.error('Delete user error:', error);
        res.status(500).json({
            error: {
                code: 'INTERNAL_SERVER_ERROR',
                message: 'Failed to delete user'
            }
        });
    }
});

/**
 * GET /:userId/bookings
 * Get user's booking history
 * Calls Booking Service API
 * Requires authentication
 */
router.get('/:userId/bookings', authMiddleware, async (req, res) => {
    try {
        const { userId } = req.params;

        // Authorization check
        if (req.user.userId !== userId && req.user.role !== 'admin') {
            return res.status(403).json({
                error: {
                    code: 'FORBIDDEN',
                    message: 'Access denied'
                }
            });
        }

        // Call Booking Service
        const bookingsData = await getUserBookings(userId, req.query);

        res.json(bookingsData);

    } catch (error) {
        console.error('Get user bookings error:', error);

        if (error.message.includes('unavailable')) {
            return res.status(503).json({
                error: {
                    code: 'SERVICE_UNAVAILABLE',
                    message: 'Booking service is currently unavailable'
                }
            });
        }

        res.status(500).json({
            error: {
                code: 'INTERNAL_SERVER_ERROR',
                message: 'Failed to fetch bookings'
            }
        });
    }
});

/**
 * GET /:userId/reviews
 * Get all reviews submitted by a user
 * Requires authentication
 */
router.get('/:userId/reviews', authMiddleware, async (req, res) => {
    try {
        const { userId } = req.params;

        // Authorization check
        if (req.user.userId !== userId && req.user.role !== 'admin') {
            return res.status(403).json({
                error: {
                    code: 'FORBIDDEN',
                    message: 'Access denied'
                }
            });
        }

        // Fetch user's reviews
        const reviews = await prisma.review.findMany({
            where: { userId },
            orderBy: { createdAt: 'desc' }
        });

        res.json({
            reviews,
            total: reviews.length
        });

    } catch (error) {
        console.error('Get user reviews error:', error);
        res.status(500).json({
            error: {
                code: 'INTERNAL_SERVER_ERROR',
                message: 'Failed to fetch reviews'
            }
        });
    }
});

module.exports = router;
