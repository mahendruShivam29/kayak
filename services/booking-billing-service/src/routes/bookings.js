const express = require('express');
const { bookingCreateSchema, bookingUpdateSchema, bookingSearchSchema } = require('../utils/validation');
const { publishBookingEvent } = require('../utils/kafka');

const router = express.Router();

/**
 * POST /bookings
 * Create new booking
 */
router.post('/', async (req, res) => {
    try {
        const validatedData = bookingCreateSchema.parse(req.body);
        const traceId = req.headers['x-trace-id'] || validatedData.traceId;

        // TODO: Implement actual database insertion with Prisma transaction
        // const result = await prisma.$transaction(async (tx) => {
        //     const booking = await tx.booking.create({
        //         data: { ...validatedData, traceId }
        //     });
        //     
        //     // Publish Kafka event
        //     await publishBookingEvent(booking.bookingId, {
        //         traceId,
        //         bookingId: booking.bookingId,
        //         userId: booking.userId,
        //         status: booking.status
        //     });
        //     
        //     return booking;
        // });

        // STUBBED RESPONSE
        const booking = {
            bookingId: 'BK' + Date.now(),
            ...validatedData,
            status: 'confirmed',
            traceId,
            bookingDate: new Date().toISOString(),
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
        };

        // Stubbed Kafka publish (will work when Kafka is running)
        try {
            await publishBookingEvent(booking.bookingId, {
                traceId,
                bookingId: booking.bookingId,
                userId: booking.userId,
                bookingType: booking.bookingType,
                status: booking.status
            });
        } catch (kafkaError) {
            console.warn('Kafka not available, skipping event publish:', kafkaError.message);
        }

        res.status(201).json(booking);

    } catch (error) {
        if (error.name === 'ZodError') {
            return res.status(400).json({
                error: {
                    code: 'VALIDATION_ERROR',
                    message: 'Invalid booking data',
                    details: error.errors
                }
            });
        }

        console.error('Create booking error:', error);
        res.status(500).json({
            error: {
                code: 'INTERNAL_SERVER_ERROR',
                message: 'Failed to create booking'
            }
        });
    }
});

/**
 * GET /bookings/:id
 * Get booking details
 */
router.get('/:id', async (req, res) => {
    try {
        const { id } = req.params;

        // TODO: Implement actual database query
        // const booking = await prisma.booking.findUnique({
        //     where: { bookingId: id },
        //     include: { billing: true }
        // });
        // 
        // if (!booking) {
        //     return res.status(404).json({ 
        //         error: { code: 'NOT_FOUND', message: 'Booking not found' } 
        //     });
        // }

        // STUBBED RESPONSE
        const booking = {
            bookingId: id,
            userId: '123-45-6789',
            bookingType: 'flight',
            listingId: 'FL001',
            status: 'confirmed',
            bookingDate: '2025-11-27T10:00:00Z',
            departureDate: '2025-12-01T08:00:00Z',
            returnDate: '2025-12-05T18:00:00Z',
            guests: 2,
            totalAmount: 599.98,
            createdAt: '2025-11-27T10:00:00Z',
            updatedAt: '2025-11-27T10:00:00Z'
        };

        res.json(booking);

    } catch (error) {
        console.error('Get booking error:', error);
        res.status(500).json({
            error: {
                code: 'INTERNAL_SERVER_ERROR',
                message: 'Failed to fetch booking'
            }
        });
    }
});

/**
 * GET /bookings/user/:userId
 * Get all bookings for a user
 */
router.get('/user/:userId', async (req, res) => {
    try {
        const { userId } = req.params;
        const query = bookingSearchSchema.parse(req.query);

        // TODO: Implement actual database query
        // const bookings = await prisma.booking.findMany({
        //     where: {
        //         userId,
        //         ...(query.bookingType && { bookingType: query.bookingType }),
        //         ...(query.status && { status: query.status })
        //     },
        //     include: { billing: true }
        // });

        // STUBBED RESPONSE
        const bookings = [
            {
                bookingId: 'BK001',
                userId: userId,
                bookingType: 'flight',
                listingId: 'FL001',
                status: 'confirmed',
                bookingDate: '2025-11-27T10:00:00Z',
                totalAmount: 599.98,
                createdAt: '2025-11-27T10:00:00Z'
            },
            {
                bookingId: 'BK002',
                userId: userId,
                bookingType: 'hotel',
                listingId: 'HTL001',
                status: 'confirmed',
                bookingDate: '2025-11-26T15:00:00Z',
                totalAmount: 899.95,
                createdAt: '2025-11-26T15:00:00Z'
            }
        ];

        res.json({
            bookings,
            total: bookings.length
        });

    } catch (error) {
        if (error.name === 'ZodError') {
            return res.status(400).json({
                error: {
                    code: 'VALIDATION_ERROR',
                    message: 'Invalid query parameters',
                    details: error.errors
                }
            });
        }

        console.error('Get user bookings error:', error);
        res.status(500).json({
            error: {
                code: 'INTERNAL_SERVER_ERROR',
                message: 'Failed to fetch bookings'
            }
        });
    }
});

/**
 * PUT /bookings/:id/cancel
 * Cancel a booking
 */
router.put('/:id/cancel', async (req, res) => {
    try {
        const { id } = req.params;
        const traceId = req.headers['x-trace-id'];

        // TODO: Implement actual cancellation in transaction
        // const booking = await prisma.$transaction(async (tx) => {
        //     const updated = await tx.booking.update({
        //         where: { bookingId: id },
        //         data: { status: 'cancelled' }
        //     });
        //     
        //     // Publish cancellation event
        //     await publishBookingEvent(id, {
        //         traceId,
        //         bookingId: id,
        //         userId: updated.userId,
        //         status: 'cancelled'
        //     });
        //     
        //     return updated;
        // });

        // STUBBED RESPONSE
        const booking = {
            bookingId: id,
            status: 'cancelled',
            updatedAt: new Date().toISOString()
        };

        // Stubbed Kafka publish
        try {
            await publishBookingEvent(id, {
                traceId,
                bookingId: id,
                status: 'cancelled'
            });
        } catch (kafkaError) {
            console.warn('Kafka not available, skipping event publish:', kafkaError.message);
        }

        res.json(booking);

    } catch (error) {
        console.error('Cancel booking error:', error);
        res.status(500).json({
            error: {
                code: 'INTERNAL_SERVER_ERROR',
                message: 'Failed to cancel booking'
            }
        });
    }
});

/**
 * PUT /bookings/:id
 * Update booking details
 */
router.put('/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const validatedData = bookingUpdateSchema.parse(req.body);

        // TODO: Implement actual update
        // const booking = await prisma.booking.update({
        //     where: { bookingId: id },
        //     data: validatedData
        // });

        // STUBBED RESPONSE
        const booking = {
            bookingId: id,
            ...validatedData,
            updatedAt: new Date().toISOString()
        };

        res.json(booking);

    } catch (error) {
        if (error.name === 'ZodError') {
            return res.status(400).json({
                error: {
                    code: 'VALIDATION_ERROR',
                    message: 'Invalid booking data',
                    details: error.errors
                }
            });
        }

        console.error('Update booking error:', error);
        res.status(500).json({
            error: {
                code: 'INTERNAL_SERVER_ERROR',
                message: 'Failed to update booking'
            }
        });
    }
});

module.exports = router;
