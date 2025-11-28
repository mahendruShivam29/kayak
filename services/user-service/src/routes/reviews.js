const express = require('express');
const { PrismaClient } = require('@prisma/client');
const { reviewCreateSchema, reviewUpdateSchema } = require('../utils/validation');
const { authMiddleware } = require('../middleware/auth');

const router = express.Router();
const prisma = new PrismaClient();

/**
 * POST /reviews
 * Create a new review for a flight/hotel/car
 * Requires authentication
 */
router.post('/', authMiddleware, async (req, res) => {
    try {
        const validatedData = reviewCreateSchema.parse(req.body);

        // Authorization check - users can only create reviews for themselves
        if (req.user.userId !== validatedData.userId && req.user.role !== 'admin') {
            return res.status(403).json({
                error: {
                    code: 'FORBIDDEN',
                    message: 'Cannot create review for another user'
                }
            });
        }

        // Create review
        const review = await prisma.review.create({
            data: validatedData
        });

        res.status(201).json(review);

    } catch (error) {
        if (error.name === 'ZodError') {
            return res.status(400).json({
                error: {
                    code: 'VALIDATION_ERROR',
                    message: 'Invalid review data',
                    details: error.errors
                }
            });
        }

        console.error('Create review error:', error);
        res.status(500).json({
            error: {
                code: 'INTERNAL_SERVER_ERROR',
                message: 'Failed to create review'
            }
        });
    }
});

/**
 * GET /reviews/:reviewId
 * Get a specific review
 */
router.get('/:reviewId', async (req, res) => {
    try {
        const { reviewId } = req.params;

        const review = await prisma.review.findUnique({
            where: { reviewId },
            include: {
                user: {
                    select: {
                        userId: true,
                        firstName: true,
                        lastName: true
                    }
                }
            }
        });

        if (!review) {
            return res.status(404).json({
                error: {
                    code: 'NOT_FOUND',
                    message: 'Review not found'
                }
            });
        }

        res.json(review);

    } catch (error) {
        console.error('Get review error:', error);
        res.status(500).json({
            error: {
                code: 'INTERNAL_SERVER_ERROR',
                message: 'Failed to fetch review'
            }
        });
    }
});

/**
 * PUT /reviews/:reviewId
 * Update a review
 * Requires authentication - users can only update their own reviews
 */
router.put('/:reviewId', authMiddleware, async (req, res) => {
    try {
        const { reviewId } = req.params;
        const validatedData = reviewUpdateSchema.parse(req.body);

        // Check if review exists and belongs to user
        const existingReview = await prisma.review.findUnique({
            where: { reviewId }
        });

        if (!existingReview) {
            return res.status(404).json({
                error: {
                    code: 'NOT_FOUND',
                    message: 'Review not found'
                }
            });
        }

        // Authorization check
        if (req.user.userId !== existingReview.userId && req.user.role !== 'admin') {
            return res.status(403).json({
                error: {
                    code: 'FORBIDDEN',
                    message: 'Cannot update another user\'s review'
                }
            });
        }

        // Update review
        const updatedReview = await prisma.review.update({
            where: { reviewId },
            data: validatedData
        });

        res.json(updatedReview);

    } catch (error) {
        if (error.name === 'ZodError') {
            return res.status(400).json({
                error: {
                    code: 'VALIDATION_ERROR',
                    message: 'Invalid review data',
                    details: error.errors
                }
            });
        }

        console.error('Update review error:', error);
        res.status(500).json({
            error: {
                code: 'INTERNAL_SERVER_ERROR',
                message: 'Failed to update review'
            }
        });
    }
});

/**
 * DELETE /reviews/:reviewId
 * Delete a review
 * Requires authentication - users can only delete their own reviews
 */
router.delete('/:reviewId', authMiddleware, async (req, res) => {
    try {
        const { reviewId } = req.params;

        // Check if review exists and belongs to user
        const existingReview = await prisma.review.findUnique({
            where: { reviewId }
        });

        if (!existingReview) {
            return res.status(404).json({
                error: {
                    code: 'NOT_FOUND',
                    message: 'Review not found'
                }
            });
        }

        // Authorization check
        if (req.user.userId !== existingReview.userId && req.user.role !== 'admin') {
            return res.status(403).json({
                error: {
                    code: 'FORBIDDEN',
                    message: 'Cannot delete another user\'s review'
                }
            });
        }

        // Delete review
        await prisma.review.delete({
            where: { reviewId }
        });

        res.status(204).send();

    } catch (error) {
        console.error('Delete review error:', error);
        res.status(500).json({
            error: {
                code: 'INTERNAL_SERVER_ERROR',
                message: 'Failed to delete review'
            }
        });
    }
});

/**
 * GET /listings/:listingId/reviews
 * Get all reviews for a specific listing (flight/hotel/car)
 */
router.get('/listings/:listingId/reviews', async (req, res) => {
    try {
        const { listingId } = req.params;
        const { listingType } = req.query;

        const where = { listingId };
        if (listingType) {
            where.listingType = listingType;
        }

        const reviews = await prisma.review.findMany({
            where,
            include: {
                user: {
                    select: {
                        userId: true,
                        firstName: true,
                        lastName: true
                    }
                }
            },
            orderBy: { createdAt: 'desc' }
        });

        // Calculate average rating
        const avgRating = reviews.length > 0
            ? reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length
            : 0;

        res.json({
            reviews,
            total: reviews.length,
            averageRating: Math.round(avgRating * 10) / 10
        });

    } catch (error) {
        console.error('Get listing reviews error:', error);
        res.status(500).json({
            error: {
                code: 'INTERNAL_SERVER_ERROR',
                message: 'Failed to fetch listing reviews'
            }
        });
    }
});

module.exports = router;
