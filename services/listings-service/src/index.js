require('dotenv').config();
const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const morgan = require('morgan');
const { PrismaClient } = require('@prisma/client');
const { initRedisClient } = require('./utils/redis');

// Import routes
const flightRoutes = require('./routes/flights');
const hotelRoutes = require('./routes/hotels');
const carRoutes = require('./routes/cars');

const app = express();
const prisma = new PrismaClient();
const PORT = process.env.PORT || 4002;

// ============================================
// Middleware
// ============================================

app.use(helmet());
app.use(cors());
app.use(express.json());
app.use(morgan('combined'));

// ============================================
// Initialize Redis (non-blocking)
// ============================================

initRedisClient().catch(err => {
    console.warn('⚠️  Redis initialization failed, caching will be disabled:', err.message);
});

// ============================================
// Health Check
// ============================================

app.get('/health', async (req, res) => {
    try {
        await prisma.$queryRaw`SELECT 1`;
        res.json({
            status: 'healthy',
            database: 'connected',
            timestamp: new Date().toISOString(),
            service: 'listings-service',
            version: '1.0.0'
        });
    } catch (error) {
        res.status(503).json({
            status: 'unhealthy',
            database: 'disconnected',
            error: error.message
        });
    }
});

// ============================================
// Routes
// ============================================

app.use('/flights', flightRoutes);
app.use('/hotels', hotelRoutes);
app.use('/cars', carRoutes);

// Root endpoint
app.get('/', (req, res) => {
    res.json({
        service: 'listings-service',
        version: '1.0.0',
        endpoints: {
            flights: {
                search: 'GET /flights/search',
                detail: 'GET /flights/:id',
                admin: 'POST/PUT/DELETE /admin/flights'
            },
            hotels: {
                search: 'GET /hotels/search',
                detail: 'GET /hotels/:id',
                admin: 'POST/PUT/DELETE /admin/hotels'
            },
            cars: {
                search: 'GET /cars/search',
                detail: 'GET /cars/:id',
                admin: 'POST/PUT/DELETE /admin/cars'
            }
        }
    });
});

// ============================================
// 404 Handler
// ============================================

app.use((req, res) => {
    res.status(404).json({
        error: {
            code: 'NOT_FOUND',
            message: `Route ${req.method} ${req.path} not found`,
            timestamp: new Date().toISOString()
        }
    });
});

// ============================================
// Error Handler
// ============================================

app.use((err, req, res, next) => {
    console.error('Error:', err);
    res.status(err.statusCode || 500).json({
        error: {
            code: err.code || 'INTERNAL_SERVER_ERROR',
            message: err.message || 'An unexpected error occurred',
            timestamp: new Date().toISOString()
        }
    });
});

// ============================================
// Start Server
// ============================================

app.listen(PORT, () => {
    console.log(`🚀 Listings Service listening on port ${PORT}`);
    console.log(`📚 Environment: ${process.env.NODE_ENV || 'development'}`);
    console.log(`💾 Database: ${process.env.DATABASE_URL ? 'Configured' : 'Not configured'}`);
    console.log(`🔴 Redis Caching: ${process.env.ENABLE_REDIS_CACHING === 'true' ? 'Enabled' : 'Disabled'}`);
});

// Graceful shutdown
process.on('SIGTERM', async () => {
    console.log('SIGTERM received, closing connections...');
    await prisma.$disconnect();
    process.exit(0);
});

module.exports = { app, prisma };
