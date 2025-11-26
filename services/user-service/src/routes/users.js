const express = require('express');
const { userUpdateSchema } = require('../utils/validation');

const router = express.Router();

/**
 * GET /users/:userId
 * Get user profile by ID
 * 
 * TODO: Implement actual database query
 * Currently returns stubbed response
 */
router.get('/:userId', async (req, res) => {
    try {
        const { userId } = req.params;

        // TODO: Fetch from database
        // const user = await prisma.user.findUnique({
        //   where: { userId },
        //   select: {
        //     userId: true,
        //     firstName: true,
        //     lastName: true,
        //     email: true,
        //     address: true,
        //     city: true,
        //     state: true,
        //     zipCode: true,
        //     phone: true,
        //     profileImageUrl: true,
        //     createdAt: true,
        //     updatedAt: true
        //   }
        // });

        // if (!user) {
        //   return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'User not found' } });
        // }

        // STUBBED RESPONSE
        const user = {
            userId: userId,
            firstName: 'Jane',
            lastName: 'Doe',
            email: 'jane.doe@example.com',
            address: '123 Main St',
            city: 'San Francisco',
            state: 'CA',
            zipCode: '94102',
            phone: '415-555-0123',
            profileImageUrl: null,
            createdAt: '2025-01-01T00:00:00Z',
            updatedAt: '2025-01-01T00:00:00Z'
        };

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
 * PUT /users/:userId
 * Update user profile
 * 
 * TODO: Implement actual database update
 * Currently returns stubbed response
 */
router.put('/:userId', async (req, res) => {
    try {
        const { userId } = req.params;
        const validatedData = userUpdateSchema.parse(req.body);

        // TODO: Update in database
        // const updatedUser = await prisma.user.update({
        //   where: { userId },
        //   data: validatedData,
        //   select: { /* same as GET */ }
        // });

        // STUBBED RESPONSE
        const updatedUser = {
            userId: userId,
            ...validatedData,
            updatedAt: new Date().toISOString()
        };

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
 * DELETE /users/:userId
 * Delete user account
 * 
 * TODO: Implement actual database deletion
 * Currently returns stubbed response
 */
router.delete('/:userId', async (req, res) => {
    try {
        const { userId } = req.params;

        // TODO: Delete from database
        // await prisma.user.delete({ where: { userId } });

        res.status(204).send();

    } catch (error) {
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
 * GET /users/:userId/bookings
 * Get user's booking history
 * 
 * TODO: Call booking-billing-service API
 * This demonstrates cross-service communication via REST
 */
router.get('/:userId/bookings', async (req, res) => {
    try {
        const { userId } = req.params;

        // TODO: Call booking service
        // const response = await axios.get(`${BOOKING_SERVICE_URL}/bookings/user/${userId}`);
        // res.json(response.data);

        // STUBBED RESPONSE
        res.json({
            bookings: [
                {
                    bookingId: 'BK001',
                    userId: userId,
                    bookingType: 'flight',
                    status: 'confirmed',
                    bookingDate: '2025-01-15T10:00:00Z'
                }
            ],
            total: 1
        });

    } catch (error) {
        console.error('Get bookings error:', error);
        res.status(500).json({
            error: {
                code: 'INTERNAL_SERVER_ERROR',
                message: 'Failed to fetch bookings'
            }
        });
    }
});

/**
 * GET /users/:userId/reviews
 * Get user's reviews
 * 
 * TODO: Implement when review model is added
 */
router.get('/:userId/reviews', async (req, res) => {
    try {
        const { userId } = req.params;

        // STUBBED RESPONSE
        res.json({
            reviews: [],
            total: 0
        });

    } catch (error) {
        console.error('Get reviews error:', error);
        res.status(500).json({
            error: {
                code: 'INTERNAL_SERVER_ERROR',
                message: 'Failed to fetch reviews'
            }
        });
    }
});

module.exports = router;
