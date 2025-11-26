// MongoDB Initialization Script
// Database: travel_analytics
// Purpose: Create collections and indexes for analytics data

// Switch to analytics database
db = db.getSiblingDB('travel_analytics');

// ============================================
// Clickstream Collection
// Stores user interaction events
// CRITICAL: Includes traceId field for journey reconstruction
// ============================================

db.createCollection('clickstream', {
    validator: {
        $jsonSchema: {
            bsonType: 'object',
            required: ['traceId', 'event', 'timestamp'],
            properties: {
                traceId: {
                    bsonType: 'string',
                    description: 'Distributed trace ID (UUID) - REQUIRED for trace diagrams'
                },
                cohortId: {
                    bsonType: 'string',
                    description: 'User cohort identifier (optional)'
                },
                userId: {
                    bsonType: 'string',
                    description: 'User ID in SSN format (NNN-NN-NNNN)'
                },
                event: {
                    bsonType: 'string',
                    description: 'Event type (e.g., page.view, search.flights, booking.created)'
                },
                page: {
                    bsonType: 'string',
                    description: 'Page URL or path'
                },
                metadata: {
                    bsonType: 'object',
                    description: 'Flexible event metadata (search params, click targets, etc.)'
                },
                timestamp: {
                    bsonType: 'date',
                    description: 'Event timestamp'
                },
                userAgent: {
                    bsonType: 'string',
                    description: 'Browser user agent string'
                },
                ipAddress: {
                    bsonType: 'string',
                    description: 'User IP address (for geo analytics)'
                }
            }
        }
    }
});

// Indexes for efficient trace queries
db.clickstream.createIndex({ traceId: 1, timestamp: 1 });
db.clickstream.createIndex({ userId: 1, timestamp: -1 });
db.clickstream.createIndex({ event: 1, timestamp: -1 });
db.clickstream.createIndex({ timestamp: -1 });
db.clickstream.createIndex({ cohortId: 1, timestamp: -1 });

print('✅ Created clickstream collection with traceId index');

// ============================================
// Traces Collection
// Aggregated user journeys for trace diagram generation
// ============================================

db.createCollection('traces', {
    validator: {
        $jsonSchema: {
            bsonType: 'object',
            required: ['traceId', 'journey', 'startTime'],
            properties: {
                traceId: {
                    bsonType: 'string',
                    description: 'Distributed trace ID (UUID)'
                },
                userId: {
                    bsonType: 'string',
                    description: 'User ID (if authenticated)'
                },
                cohortId: {
                    bsonType: 'string',
                    description: 'Cohort identifier'
                },
                journey: {
                    bsonType: 'array',
                    description: 'Ordered array of events in this trace',
                    items: {
                        bsonType: 'object',
                        required: ['event', 'timestamp'],
                        properties: {
                            event: { bsonType: 'string' },
                            page: { bsonType: 'string' },
                            timestamp: { bsonType: 'date' },
                            metadata: { bsonType: 'object' }
                        }
                    }
                },
                startTime: {
                    bsonType: 'date',
                    description: 'First event timestamp'
                },
                endTime: {
                    bsonType: 'date',
                    description: 'Last event timestamp'
                },
                durationMs: {
                    bsonType: 'int',
                    description: 'Total journey duration in milliseconds'
                }
            }
        }
    }
});

db.traces.createIndex({ traceId: 1 }, { unique: true });
db.traces.createIndex({ userId: 1, startTime: -1 });
db.traces.createIndex({ cohortId: 1 });

print('✅ Created traces collection for journey reconstruction');

// ============================================
// Reports Collection
// Pre-computed analytics for admin dashboards
// ============================================

db.createCollection('reports');

db.reports.createIndex({ reportType: 1, generatedAt: -1 });
db.reports.createIndex({ generatedAt: -1 });

print('✅ Created reports collection for pre-computed analytics');

// ============================================
// Booking Events Collection
// Consumed from Kafka bookings.events topic
// ============================================

db.createCollection('booking_events', {
    validator: {
        $jsonSchema: {
            bsonType: 'object',
            required: ['traceId', 'bookingId', 'status', 'timestamp'],
            properties: {
                traceId: {
                    bsonType: 'string',
                    description: 'Trace ID from booking request'
                },
                bookingId: {
                    bsonType: 'string'
                },
                userId: {
                    bsonType: 'string'
                },
                bookingType: {
                    enum: ['flight', 'hotel', 'car']
                },
                status: {
                    enum: ['pending', 'confirmed', 'cancelled', 'failed']
                },
                timestamp: {
                    bsonType: 'date'
                },
                metadata: {
                    bsonType: 'object'
                }
            }
        }
    }
});

db.booking_events.createIndex({ traceId: 1 });
db.booking_events.createIndex({ bookingId: 1 });
db.booking_events.createIndex({ userId: 1, timestamp: -1 });
db.booking_events.createIndex({ status: 1, timestamp: -1 });

print('✅ Created booking_events collection');

// ============================================
// Insert Sample Documents (for testing)
// ============================================

// Sample clickstream event
db.clickstream.insertOne({
    traceId: '550e8400-e29b-41d4-a716-446655440000',
    userId: '123-45-6789',
    cohortId: 'premium-users',
    event: 'page.view',
    page: '/',
    metadata: {
        referrer: 'google.com',
        campaign: 'summer-sale'
    },
    timestamp: new Date(),
    userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)',
    ipAddress: '192.168.1.1'
});

print('✅ Inserted sample clickstream event');

// Sample trace
db.traces.insertOne({
    traceId: '550e8400-e29b-41d4-a716-446655440000',
    userId: '123-45-6789',
    cohortId: 'premium-users',
    journey: [
        {
            event: 'page.view',
            page: '/',
            timestamp: new Date(Date.now() - 300000),
            metadata: {}
        },
        {
            event: 'search.flights',
            page: '/search',
            timestamp: new Date(Date.now() - 240000),
            metadata: { from: 'SFO', to: 'NYC' }
        },
        {
            event: 'listing.click',
            page: '/results',
            timestamp: new Date(Date.now() - 120000),
            metadata: { flightId: 'FL001' }
        },
        {
            event: 'booking.created',
            page: '/booking',
            timestamp: new Date(),
            metadata: { bookingId: 'BK001' }
        }
    ],
    startTime: new Date(Date.now() - 300000),
    endTime: new Date(),
    durationMs: 300000
});

print('✅ Inserted sample trace');

// ============================================
// Create Admin User (if needed)
// ============================================

// Note: User authentication is handled by MySQL
// This is just for reference

print('\n====================================');
print('MongoDB Initialization Complete!');
print('====================================');
print('Collections created:');
print('  - clickstream (with traceId index)');
print('  - traces (for journey reconstruction)');
print('  - reports (pre-computed analytics)');
print('  - booking_events (from Kafka)');
print('\nSample data inserted for testing.');
print('Ready to consume Kafka events!');
