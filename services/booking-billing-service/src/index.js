require('dotenv').config();
const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const morgan = require('morgan');
const { PrismaClient } = require('@prisma/client');
const { initKafka, subscribeToBookingCommands, disconnectKafka } = require('./utils/kafka');

// Import routes
const bookingRoutes = require('./routes/bookings');
const billingRoutes = require('./routes/billing');

const app = express();
const prisma = new PrismaClient();
const PORT = process.env.PORT || 4003;

// ============================================
// Middleware
// ============================================

app.use(helmet());
app.use(cors());
app.use(express.json());
app.use(morgan('combined'));

// TraceId middleware
app.use((req, res, next) => {
    const traceId = req.headers['x-trace-id'];
    if (traceId) {
        req.traceId = traceId;
        res.setHeader('X-Trace-Id', traceId);
    }
    next();
});

// ============================================
// Initialize Kafka (non-blocking)
// ============================================

const enableKafka = process.env.ENABLE_KAFKA !== 'false';

if (enableKafka) {
    initKafka();

    // Subscribe to booking commands (optional - for async processing)
    subscribeToBookingCommands(async (command) => {
        console.log('Processing booking command:', command);
        // TODO: Implement command processing
    }).catch(err => {
        console.warn('⚠️  Kafka subscription failed, continuing without Kafka:', err.message);
    });
} else {
    console.log('⚠️  Kafka integration is disabled');
}

// ============================================
// Health Check
// ============================================

app.get('/health', async (req, res) => {
    try {
        await prisma.$queryRaw`SELECT 1`;
        res.json({
            status: 'healthy',
            database: 'connected',
            kafka: enableKafka ? 'enabled' : 'disabled',
            timestamp: new Date().toISOString(),
            service: 'booking-billing-service',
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

app.use('/bookings', bookingRoutes);
app.use('/billing', billingRoutes);

// Root endpoint
app.get('/', (req, res) => {
    res.json({
        service: 'booking-billing-service',
        version: '1.0.0',
        description: 'Transaction service for bookings and billing',
        endpoints: {
            bookings: {
                create: 'POST /bookings',
                getById: 'GET /bookings/:id',
                getByUser: 'GET /bookings/user/:userId',
                cancel: 'PUT /bookings/:id/cancel',
                update: 'PUT /bookings/:id'
            },
            billing: {
                processPayment: 'POST /billing/pay',
                search: 'GET /billing/search',
                getById: 'GET /billing/:id',
                getByBooking: 'GET /billing/booking/:bookingId'
            }
        },
        kafkaTopics: {
            produces: ['bookings.events'],
            consumes: ['bookings.commands']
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
            timestamp: new Date().toISOString(),
            ...(req.traceId && { traceId: req.traceId })
        }
    });
});

// ============================================
// Start Server
// ============================================

app.listen(PORT, () => {
    console.log(`🚀 Booking & Billing Service listening on port ${PORT}`);
    console.log(`📚 Environment: ${process.env.NODE_ENV || 'development'}`);
    console.log(`💾 Database: ${process.env.DATABASE_URL ? 'Configured' : 'Not configured'}`);
    console.log(`📨 Kafka: ${enableKafka ? 'Enabled' : 'Disabled'}`);
});

// Graceful shutdown
process.on('SIGTERM', async () => {
    console.log('SIGTERM received, closing connections...');
    await prisma.$disconnect();
    await disconnectKafka();
    process.exit(0);
});

module.exports = { app, prisma };
