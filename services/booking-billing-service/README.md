# Booking & Billing Service

## Purpose
Handles all transactional operations for bookings and payments. **Strictly uses MySQL only** to maintain ACID guarantees for financial transactions. Implements Kafka integration for event-driven workflows.

## Architecture Layer
**Transaction Service** (Professor's Conceptual Layer)

## Responsibilities
- Create, update, cancel bookings
- Process payment transactions
- Generate billing invoices
- Publish booking events to Kafka
- Consume booking commands from Kafka
- Ensure transactional consistency (rollback on failures)
- **CRITICAL**: Only accesses MySQL database (no MongoDB or other service DBs)

## Technology Stack
- **Runtime**: Node.js 18+
- **Framework**: Express.js
- **ORM**: Prisma
- **Database**: MySQL (ACID transactions)
- **Messaging**: KafkaJS
- **Validation**: Zod

## Owned Resources

### Database Tables (MySQL ONLY)
- `bookings` - Reservation records
- `billing` - Payment transactions

### Kafka Topics

#### Producer (Publishes to)
- `bookings.events` - Booking lifecycle events
  - Maps to professor's **"Topic-Discharge"** concept
  - Schema: `{ traceId, bookingId, userId, status, timestamp }`

#### Consumer (Listens to)
- `bookings.commands` - Booking creation/cancellation requests
  - Maps to professor's **"Topic-Admission"** concept
  - Schema: `{ traceId, userId, bookingType, listingId, action }`

## API Endpoints

| Method | Path | Description |
|--------|------|-------------|
| POST | `/bookings` | Create new booking |
| GET | `/bookings/:id` | Get booking details |
| GET | `/bookings/user/:userId` | Get user's bookings |
| PUT | `/bookings/:id/cancel` | Cancel booking |
| POST | `/billing/pay` | Process payment |
| GET | `/billing/search` | Search billing records |

## Database Separation Rule

❌ **NEVER DO THIS**:
```javascript
// WRONG: Accessing MongoDB from this service
const mongoClient = require('mongodb');
const clicks = await mongoClient.db().collection('clickstream').find();
```

✅ **CORRECT**:
```javascript
// RIGHT: Call analytics service API
const axios = require('axios');
const response = await axios.get(`${ANALYTICS_SERVICE_URL}/analytics/user/${userId}`);
```

## Kafka Integration Example

### Publishing Booking Event
```javascript
// When booking is created
await kafkaProducer.send({
  topic: 'bookings.events',
  messages: [{
    key: bookingId,
    value: JSON.stringify({
      traceId: req.headers['x-trace-id'], // Propagate traceId
      bookingId,
      userId,
      bookingType: 'flight',
      status: 'confirmed',
      timestamp: new Date().toISOString()
    })
  }]
});
```

### Consuming Booking Commands
```javascript
// Kafka consumer listens for booking requests
await kafkaConsumer.subscribe({ topic: 'bookings.commands' });

kafkaConsumer.run({
  eachMessage: async ({ message }) => {
    const command = JSON.parse(message.value.toString());
    
    // Process booking in transaction
    await prisma.$transaction(async (tx) => {
      const booking = await tx.booking.create({ data: command });
      const billing = await tx.billing.create({ data: billingInfo });
      
      // If any step fails, entire transaction rolls back
    });
    
    // Publish event
    await publishBookingEvent(booking);
  }
});
```

## Local Development

```bash
npm install
npx prisma generate
npx prisma migrate dev
npm run dev
```

## Environment Variables

```env
PORT=4003
MYSQL_HOST=mysql
MYSQL_DATABASE=travel_system
MYSQL_USER=travel_user
MYSQL_PASSWORD=travel_password_123
KAFKA_BOOTSTRAP_SERVERS=kafka:9092
KAFKA_GROUP_ID=booking-billing-group
```

## Example Requests

### Create Booking (Stubbed)
```bash
curl -X POST http://localhost:4003/bookings \
  -H "Content-Type: application/json" \
  -H "X-TraceId: 550e8400-e29b-41d4-a716-446655440000" \
  -d '{
    "userId": "123-45-6789",
    "bookingType": "flight",
    "listingId": "FL001",
    "guests": 2,
    "totalAmount": 599.98
  }'
```

Expected response:
```json
{
  "bookingId": "BK001",
  "userId": "123-45-6789",
  "bookingType": "flight",
  "listingId": "FL001",
  "status": "confirmed",
  "createdAt": "2025-11-26T14:46:07Z"
}
```

## Prisma Schema (Bookings & Billing)

```prisma
model Booking {
  bookingId String @id @default(uuid())
  userId String @db.VarChar(11)
  bookingType String // flight, hotel, car
  listingId String
  status String @default("pending")
  bookingDate DateTime @default(now())
  checkInDate DateTime?
  checkOutDate DateTime?
  guests Int
  totalAmount Decimal
  createdAt DateTime @default(now())
  
  billing Billing[]
  
  @@index([userId])
  @@map("bookings")
}

model Billing {
  billingId String @id @default(uuid())
  bookingId String
  userId String @db.VarChar(11)
  transactionDate DateTime @default(now())
  totalAmount Decimal
  paymentMethod String
  transactionStatus String @default("pending")
  invoiceDetails Json?
  
  booking Booking @relation(fields: [bookingId], references: [bookingId])
  
  @@index([userId])
  @@index([bookingId])
  @@map("billing")
}
```

## Transaction Workflow (TODO)

```javascript
// Multi-step booking workflow with rollback capability
async function createBookingWithPayment(bookingData, paymentData) {
  return await prisma.$transaction(async (tx) => {
    // 1. Create booking
    const booking = await tx.booking.create({ data: bookingData });
    
    // 2. Process payment
    const billing = await tx.billing.create({
      data: { ...paymentData, bookingId: booking.bookingId }
    });
    
    // 3. Update listing inventory (TODO: call listings service)
    // 4. Send confirmation email (TODO: email service)
    
    // If any step throws, entire transaction rolls back
    return { booking, billing };
  });
}
```

## Future Enhancements

- [ ] Implement multi-step transaction workflow
- [ ] Add payment gateway integration (Stripe, PayPal)
- [ ] Implement refund processing
- [ ] Add booking confirmation emails
- [ ] Implement deadletter queue for failed Kafka messages
- [ ] Add distributed transaction coordinator (SAGA pattern)
