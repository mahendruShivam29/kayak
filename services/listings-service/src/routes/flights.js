const express = require('express');
const { flightCreateSchema, flightUpdateSchema, flightSearchSchema } = require('../utils/validation');
const { getOrSetCache, hashQuery, invalidateCache } = require('../utils/redis');

const router = express.Router();

/**
 * GET /flights/search
 * Search flights with optional filters
 */
router.get('/search', async (req, res) => {
    try {
        // Validate query parameters
        const validatedQuery = flightSearchSchema.parse(req.query);

        // Generate cache key
        const cacheKey = `search:flights:${hashQuery(validatedQuery)}`;
        const cacheTTL = parseInt(process.env.SEARCH_CACHE_TTL) || 300;

        // Get from cache or execute query
        const result = await getOrSetCache(cacheKey, cacheTTL, async () => {
            // TODO: Implement actual database query with Prisma
            // const flights = await prisma.flight.findMany({
            //     where: buildFlightFilter(validatedQuery)
            // });

            // STUBBED RESPONSE
            return [
                {
                    flightId: 'AA-123',
                    airlineNumber: 'AA',
                    airlineName: 'American Airlines',
                    departureAirport: validatedQuery.from || 'SFO',
                    arrivalAirport: validatedQuery.to || 'JFK',
                    departureDateTime: '2025-12-01T08:00:00Z',
                    arrivalDateTime: '2025-12-01T16:30:00Z',
                    duration: 330,
                    flightClass: validatedQuery.class || 'economy',
                    fare: 299.99,
                    totalSeats: 180,
                    economyReward: 15.00,
                    businessReward: 45.00,
                    firstClassReward: 90.00,
                    rating: 4.5,
                    reviewCount: 1250,
                    profileImage: null
                },
                {
                    flightId: 'UA-456',
                    airlineNumber: 'UA',
                    airlineName: 'United Airlines',
                    departureAirport: validatedQuery.from || 'SFO',
                    arrivalAirport: validatedQuery.to || 'JFK',
                    departureDateTime: '2025-12-01T10:00:00Z',
                    arrivalDateTime: '2025-12-01T18:45:00Z',
                    duration: 345,
                    flightClass: validatedQuery.class || 'economy',
                    fare: 349.99,
                    totalSeats: 200,
                    economyReward: 17.50,
                    businessReward: 52.50,
                    firstClassReward: 105.00,
                    rating: 4.3,
                    reviewCount: 980,
                    profileImage: null
                }
            ];
        });

        res.json({
            flights: result.data,
            total: result.data.length,
            cached: result.cached,
            filters: validatedQuery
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

        console.error('Flight search error:', error);
        res.status(500).json({
            error: {
                code: 'INTERNAL_SERVER_ERROR',
                message: 'Failed to search flights'
            }
        });
    }
});

/**
 * GET /flights/:id
 * Get specific flight details
 */
router.get('/:id', async (req, res) => {
    try {
        const { id } = req.params;

        const cacheKey = `flight:${id}`;
        const cacheTTL = parseInt(process.env.DETAIL_CACHE_TTL) || 600;

        const result = await getOrSetCache(cacheKey, cacheTTL, async () => {
            // TODO: Implement actual database query
            // const flight = await prisma.flight.findUnique({ where: { flightId: id } });
            // if (!flight) throw new Error('Flight not found');
            // return flight;

            // STUBBED RESPONSE
            return {
                flightId: id,
                airlineNumber: 'AA',
                airlineName: 'American Airlines',
                departureAirport: 'SFO',
                arrivalAirport: 'JFK',
                departureDateTime: '2025-12-01T08:00:00Z',
                arrivalDateTime: '2025-12-01T16:30:00Z',
                duration: 330,
                flightClass: 'economy',
                fare: 299.99,
                totalSeats: 180,
                economyReward: 15.00,
                businessReward: 45.00,
                firstClassReward: 90.00,
                rating: 4.5,
                reviewCount: 1250,
                profileImage: null
            };
        });

        res.json(result.data);

    } catch (error) {
        console.error('Get flight error:', error);
        res.status(error.message === 'Flight not found' ? 404 : 500).json({
            error: {
                code: error.message === 'Flight not found' ? 'NOT_FOUND' : 'INTERNAL_SERVER_ERROR',
                message: error.message || 'Failed to fetch flight'
            }
        });
    }
});

/**
 * POST /admin/flights
 * Create new flight listing (Admin only)
 */
router.post('/admin/flights', async (req, res) => {
    try {
        const validatedData = flightCreateSchema.parse(req.body);

        // TODO: Implement actual database insertion
        // const flight = await prisma.flight.create({ data: validatedData });

        // Invalidate search cache
        await invalidateCache('search:flights:*');

        // STUBBED RESPONSE
        const flight = {
            ...validatedData,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
        };

        res.status(201).json(flight);

    } catch (error) {
        if (error.name === 'ZodError') {
            return res.status(400).json({
                error: {
                    code: 'VALIDATION_ERROR',
                    message: 'Invalid flight data',
                    details: error.errors
                }
            });
        }

        console.error('Create flight error:', error);
        res.status(500).json({
            error: {
                code: 'INTERNAL_SERVER_ERROR',
                message: 'Failed to create flight'
            }
        });
    }
});

/**
 * PUT /admin/flights/:id
 * Update flight listing (Admin only)
 */
router.put('/admin/flights/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const validatedData = flightUpdateSchema.parse(req.body);

        // TODO: Implement actual database update
        // const flight = await prisma.flight.update({
        //     where: { flightId: id },
        //     data: validatedData
        // });

        // Invalidate caches
        await invalidateCache('search:flights:*');
        await invalidateCache(`flight:${id}`);

        // STUBBED RESPONSE
        const flight = {
            flightId: id,
            ...validatedData,
            updatedAt: new Date().toISOString()
        };

        res.json(flight);

    } catch (error) {
        if (error.name === 'ZodError') {
            return res.status(400).json({
                error: {
                    code: 'VALIDATION_ERROR',
                    message: 'Invalid flight data',
                    details: error.errors
                }
            });
        }

        console.error('Update flight error:', error);
        res.status(500).json({
            error: {
                code: 'INTERNAL_SERVER_ERROR',
                message: 'Failed to update flight'
            }
        });
    }
});

/**
 * DELETE /admin/flights/:id
 * Delete flight listing (Admin only)
 */
router.delete('/admin/flights/:id', async (req, res) => {
    try {
        const { id } = req.params;

        // TODO: Implement actual database deletion
        // await prisma.flight.delete({ where: { flightId: id } });

        // Invalidate caches
        await invalidateCache('search:flights:*');
        await invalidateCache(`flight:${id}`);

        res.status(204).send();

    } catch (error) {
        console.error('Delete flight error:', error);
        res.status(500).json({
            error: {
                code: 'INTERNAL_SERVER_ERROR',
                message: 'Failed to delete flight'
            }
        });
    }
});

module.exports = router;
