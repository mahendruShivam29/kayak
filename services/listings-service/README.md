# Listings Service

## Purpose
Provides search and retrieval functionality for flights, hotels, and rental cars. Implements Redis caching for frequently accessed data to improve performance.

## Architecture Layer
**Retrieval Service** (Professor's Conceptual Layer)

## Responsibilities
- Flight search with filter support (price, time, airline, class)
- Hotel search with amenities and star rating filters
- Car rental search with vehicle type and pricing filters
- Admin endpoints for listing management (CRUD)
- Redis caching layer for search results (5-minute TTL)
- Rate limiting for public search endpoints

## Technology Stack
- **Runtime**: Node.js 18+
- **Framework**: Express.js
- **ORM**: Prisma
- **Database**: MySQL (listing inventory)
- **Cache**: Redis
- **Validation**: Zod
- **Logging**: Winston

## Owned Resources

### Database Tables (MySQL)
- `flights` - Flight listings with schedules and pricing
- `hotels` - Hotel properties with rooms and amenities
- `cars` - Rental car inventory

### Kafka Topics
None (synchronous retrieval service)

### Redis Keys
- `search:flights:{hash}` - Cached flight search results
- `search:hotels:{hash}` - Cached hotel search results
- `search:cars:{hash}` - Cached car search results

## API Endpoints

| Method | Path | Description | Caching |
|--------|------|-------------|---------|
| GET | `/flights/search` | Search flights | ✅ 5 min |
| GET | `/hotels/search` | Search hotels | ✅ 5 min |
| GET | `/cars/search` | Search rental cars | ✅ 5 min |
| GET | `/flights/:id` | Get flight details | ✅ 10 min |
| POST | `/admin/flights` | Create flight listing | No |
| PUT | `/admin/flights/:id` | Update flight listing | No |
| DELETE | `/admin/flights/:id` | Delete flight listing | No |

## Query Parameters

### Flight Search
```
?from=SFO&to=NYC&date=2025-12-01&passengers=2&class=economy&maxPrice=500&airline=United
```

### Hotel Search
```
?city=New+York&checkIn=2025-12-01&checkOut=2025-12-05&guests=2&minStars=3&maxPrice=200
```

### Car Search
```
?location=SFO&pickupDate=2025-12-01&returnDate=2025-12-05&carType=SUV&maxPrice=50
```

## Redis Caching Strategy

```javascript
// Pseudo-code for caching pattern
async function searchFlights(query) {
  const cacheKey = `search:flights:${hashQuery(query)}`;
  
  // Try cache first
  const cached = await redis.get(cacheKey);
  if (cached) {
    return JSON.parse(cached);
  }
  
  // Query database
  const results = await prisma.flight.findMany({ where: buildFilter(query) });
  
  // Cache results (5 minutes)
  await redis.setex(cacheKey, 300, JSON.stringify(results));
  
  return results;
}
```

## OpenAPI Specification
See [openapi.yaml](./openapi.yaml)

## Local Development

```bash
npm install
npx prisma generate
npx prisma migrate dev
npm run dev
```

## Environment Variables

```env
PORT=4002
MYSQL_HOST=mysql
MYSQL_DATABASE=travel_system
MYSQL_USER=travel_user
MYSQL_PASSWORD=travel_password_123
REDIS_HOST=redis
REDIS_PORT=6379
REDIS_PASSWORD=redis_password_123
ENABLE_REDIS_CACHING=true
```

## Example Requests

### Search Flights (Stubbed)
```bash
curl "http://localhost:4002/flights/search?from=SFO&to=NYC&date=2025-12-01&passengers=2"
```

Expected response:
```json
{
  "flights": [
    {
      "flightId": "FL001",
      "airline": "United Airlines",
      "departureAirport": "SFO",
      "arrivalAirport": "JFK",
      "departureDateTime": "2025-12-01T08:00:00Z",
      "arrivalDateTime": "2025-12-01T16:30:00Z",
      "price": 299.99,
      "class": "economy",
      "totalSeats": 180,
      "rating": 4.5
    }
  ],
  "total": 1,
  "cached": false
}
```

### Search Hotels (Stubbed)
```bash
curl "http://localhost:4002/hotels/search?city=San+Francisco&checkIn=2025-12-01&checkOut=2025-12-05&guests=2"
```

## Database Schema (Prisma)

```prisma
model Flight {
  flightId String @id
  airline String
  departureAirport String
  arrivalAirport String
  departureDateTime DateTime
  arrivalDateTime DateTime
  duration Int
  class String
  price Decimal
  totalSeats Int
  rating Decimal?
}

model Hotel {
  hotelId String @id
  name String
  address String
  city String
  state String
  zipCode String
  starRating Int
  numRooms Int
  pricePerNight Decimal
  amenities Json
  rating Decimal?
}

model Car {
  carId String @id
  carType String
  providerName String
  modelYear Int
  transmissionType String
  seats Int
  dailyPrice Decimal
  availabilityStatus String
  rating Decimal?
}
```

## Performance Targets

- Search latency (without cache): < 200ms
- Search latency (with cache): < 20ms
- Cache hit rate: > 70%
- Concurrent requests: 100+ req/s

## Future Enhancements

- [ ] Elasticsearch integration for full-text search
- [ ] Personalized search results based on user history
- [ ] Dynamic pricing based on demand
- [ ] Inventory management with real-time availability
- [ ] Integration with external APIs (Amadeus, Expedia)
