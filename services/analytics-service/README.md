# Analytics Service

## Purpose
Collects and analyzes user behavior, clickstream data, and generates business intelligence reports. **Strictly uses MongoDB only** for flexible schema and time-series data. **Critical**: Implements distributed tracing with `traceId` field in all documents.

## Architecture Layer
**Back End Service** (Professor's Conceptual Layer)

## Responsibilities
- Consume clickstream events from Kafka
- Store user interaction traces with `traceId`
- Generate admin analytics reports
- Provide user journey reconstruction
- Cohort analysis
- **CRITICAL**: Only accesses MongoDB (no MySQL or other service DBs)
- Cross-service data fetching via REST APIs only

## Technology Stack
- **Runtime**: Node.js 18+
- **Framework**: Express.js
- **Database**: MongoDB (flexible schema)
- **ODM**: Mongoose
- **Messaging**: KafkaJS
- **Logging**: Winston

## Owned Resources

### Database Collections (MongoDB ONLY)
- `clickstream` - User interaction events (with `traceId`)
- `traces` - Aggregated user journeys (with `traceId` and `cohortId`)
- `reports` - Pre-computed analytics

### Kafka Topics

#### Consumer (Listens to)
- `analytics.clicks` - Clickstream events from frontend
  - Maps to professor's **"Topic-Admission"** concept
  - Schema: `{ traceId, userId, event, page, metadata, timestamp }`

- `bookings.events` - Booking lifecycle events (optional)
  - For revenue analytics

## MongoDB Schema Design (Critical: TraceId Field)

### Clickstream Collection
```javascript
{
  _id: ObjectId("..."),
  traceId: "550e8400-e29b-41d4-a716-446655440000", // REQUIRED
  cohortId: "premium-users", // Optional
  userId: "123-45-6789",
  event: "search.flights",
  page: "/search",
  metadata: {
    from: "SFO",
    to: "NYC",
    passengers: 2
  },
  timestamp: ISODate("2025-11-26T14:46:07Z"),
  userAgent: "Mozilla/5.0...",
  ipAddress: "192.168.1.1"
}
```

### Traces Collection (For Journey Reconstruction)
```javascript
{
  _id: ObjectId("..."),
  traceId: "550e8400-e29b-41d4-a716-446655440000",
  userId: "123-45-6789",
  cohortId: "premium-users",
  journey: [
    { event: "page.view", page: "/", timestamp: "..." },
    { event: "search.flights", page: "/search", timestamp: "..." },
    { event: "listing.click", listingId: "FL001", timestamp: "..." },
    { event: "booking.created", bookingId: "BK001", timestamp: "..." }
  ],
  startTime: ISODate("..."),
  endTime: ISODate("..."),
  durationMs: 45000
}
```

## API Endpoints

### Admin Analytics (Stubbed Responses)
| Method | Path | Description |
|--------|------|-------------|
| GET | `/analytics/admin/revenue/top-properties` | Top revenue properties |
| GET | `/analytics/admin/revenue/by-city` | Revenue by city |
| GET | `/analytics/providers/top-sellers` | Top-selling providers |
| GET | `/analytics/traffic/page-clicks` | Page click statistics |
| GET | `/analytics/traffic/listing-clicks` | Listing click statistics |
| GET | `/analytics/traffic/least-seen-areas` | Underperforming pages |

### Trace Diagrams
| Method | Path | Description |
|--------|------|-------------|
| GET | `/analytics/traces/user/:userId` | User journey reconstruction |
| GET | `/analytics/traces/cohort/:cohortId` | Cohort behavior analysis |
| GET | `/analytics/traces/trace/:traceId` | Specific trace details |

## Database Separation Rule

❌ **NEVER DO THIS**:
```javascript
// WRONG: Accessing MySQL from this service
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
const users = await prisma.user.findMany();
```

✅ **CORRECT**:
```javascript
// RIGHT: Call user service API
const axios = require('axios');
const response = await axios.get(`${USER_SERVICE_URL}/users/${userId}`, {
  headers: { 'X-Trace-Id': traceId }
});
const user = response.data;
```

## Kafka Consumer Example

```javascript
const { Kafka } = require('kafkajs');
const mongoose = require('mongoose');
const Clickstream = require('./models/Clickstream');

const kafka = new Kafka({
  brokers: [process.env.KAFKA_BOOTSTRAP_SERVERS]
});

const consumer = kafka.consumer({ groupId: 'analytics-group' });

await consumer.subscribe({ topic: 'analytics.clicks' });

await consumer.run({
  eachMessage: async ({ message }) => {
    const event = JSON.parse(message.value.toString());
    
    // Store in MongoDB with traceId
    await Clickstream.create({
      traceId: event.traceId, // Propagated from frontend
      userId: event.userId,
      event: event.event,
      page: event.page,
      metadata: event.metadata,
      timestamp: new Date(event.timestamp)
    });
    
    console.log(`Stored clickstream event: ${event.event} (traceId: ${event.traceId})`);
  }
});
```

## Mongoose Schema

```javascript
// models/Clickstream.js
const mongoose = require('mongoose');

const clickstreamSchema = new mongoose.Schema({
  traceId: { type: String, required: true, index: true },
  cohortId: { type: String, index: true },
  userId: String,
  event: { type: String, required: true },
  page: String,
  metadata: mongoose.Schema.Types.Mixed,
  timestamp: { type: Date, default: Date.now, index: true },
  userAgent: String,
  ipAddress: String
});

// Index for efficient trace queries
clickstreamSchema.index({ traceId: 1, timestamp: 1 });
clickstreamSchema.index({ userId: 1, timestamp: -1 });

module.exports = mongoose.model('Clickstream', clickstreamSchema);
```

## Local Development

```bash
npm install
npm run dev
```

## Environment Variables

```env
PORT=4004
MONGO_HOST=mongodb
MONGO_PORT=27017
MONGO_DATABASE=travel_analytics
MONGO_USER=mongo_user
MONGO_PASSWORD=mongo_password_123
KAFKA_BOOTSTRAP_SERVERS=kafka:9092
KAFKA_GROUP_ID=analytics-group
USER_SERVICE_URL=http://user-service:4001
```

## Example Requests

### Get User Journey (Trace Diagram)
```bash
curl "http://localhost:4004/analytics/traces/user/123-45-6789"
```

Expected response (stubbed):
```json
{
  "userId": "123-45-6789",
  "traces": [
    {
      "traceId": "550e8400-e29b-41d4-a716-446655440000",
      "journey": [
        { "event": "page.view", "timestamp": "2025-11-26T14:00:00Z" },
        { "event": "search.flights", "timestamp": "2025-11-26T14:01:00Z" },
        { "event": "booking.created", "timestamp": "2025-11-26T14:05:00Z" }
      ],
      "durationMs": 300000
    }
  ],
  "totalTraces": 1
}
```

### Top Revenue Properties
```bash
curl "http://localhost:4004/analytics/admin/revenue/top-properties?limit=10"
```

Expected response (stubbed):
```json
{
  "properties": [
    {
      "propertyId": "HTL001",
      "propertyName": "Grand Hotel SF",
      "revenue": 125000.50,
      "bookings": 450
    }
  ],
  "total": 1
}
```

## TraceId Flow

```
1. User clicks "Search Flights" in frontend
   ↓
2. Frontend calls API Gateway with X-Trace-Id header
   ↓
3. Gateway generates/propagates traceId
   ↓
4. Listings service searches flights (traceId in logs)
   ↓
5. Frontend publishes to Kafka: analytics.clicks
   {
     traceId: "550e8400...",
     event: "search.flights",
     ...
   }
   ↓
6. Analytics service consumes and stores in MongoDB
   {
     _id: ...,
     traceId: "550e8400...",
     event: "search.flights",
     timestamp: ...
   }
   ↓
7. Admin queries: GET /analytics/traces/trace/550e8400...
   Returns full user journey for debugging
```

## Future Enhancements

- [ ] Real-time dashboard with WebSocket updates
- [ ] Machine learning for user behavior prediction
- [ ] A/B testing framework
- [ ] Funnel analysis (search → view → book conversion)
- [ ] Anomaly detection (fraud, bot traffic)
- [ ] Data export to data warehouse (BigQuery, Redshift)
