# API Gateway Service

## Purpose
Edge routing service that acts as the single entry point for all client requests. Handles authentication, request validation, and routes traffic to appropriate backend microservices.

## Architecture Layer
**Front End Service** (Professor's Conceptual Layer)

## Responsibilities
- JWT authentication and token validation
- Request routing to downstream services
- Global error handling and response standardization
- CORS configuration for frontend access
- TraceId generation for distributed tracing
- Rate limiting (TODO)
- API documentation via Swagger UI

## Technology Stack
- **Runtime**: Node.js 18+
- **Framework**: Express.js
- **Validation**: Zod
- **HTTP Client**: Axios
- **Logging**: Winston

## Owned Resources

### Databases
None (stateless service)

### Kafka Topics
None (pure HTTP gateway)

## Downstream Services

| Route | Target Service | Purpose |
|-------|---------------|---------|
| `/api/users/**` | user-service:4001 | User management |
| `/api/listings/**` | listings-service:4002 | Search flights/hotels/cars |
| `/api/bookings/**` | booking-billing-service:4003 | Bookings |
| `/api/billing/**` | booking-billing-service:4003 | Billing |
| `/api/analytics/**` | analytics-service:4004 | Analytics |
| `/api/concierge/**` | ai-concierge:8001 | AI recommendations |

## OpenAPI Specification
See [openapi.yaml](./openapi.yaml)

## Local Development

```bash
# Install dependencies
npm install

# Run in development mode
npm run dev

# Run tests
npm test

# Lint
npm run lint
```

## Docker

```bash
# Build image
docker build -t api-gateway .

# Run container
docker run -p 4000:4000 --env-file .env api-gateway
```

## Environment Variables

```env
PORT=4000
NODE_ENV=development
JWT_SECRET=your-secret-key
USER_SERVICE_URL=http://user-service:4001
LISTINGS_SERVICE_URL=http://listings-service:4002
BOOKING_BILLING_SERVICE_URL=http://booking-billing-service:4003
ANALYTICS_SERVICE_URL=http://analytics-service:4004
AI_CONCIERGE_URL=http://ai-concierge:8001
ENABLE_CORS=true
CORS_ORIGIN=http://localhost:3000
```

## Example API Calls

### Health Check
```bash
curl http://localhost:4000/health
```

Expected response:
```json
{
  "status": "healthy",
  "timestamp": "2025-11-26T14:46:07Z",
  "uptime": 1234.56
}
```

### User Login (Proxied to user-service)
```bash
curl -X POST http://localhost:4000/api/users/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "jane.doe@example.com",
    "password": "Password123!"
  }'
```

Expected response:
```json
{
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "userId": "123-45-6789",
    "firstName": "Jane",
    "lastName": "Doe",
    "email": "jane.doe@example.com"
  }
}
```

### Flight Search (Proxied to listings-service)
```bash
curl "http://localhost:4000/api/listings/flights/search?from=SFO&to=NYC&date=2025-12-01&passengers=2" \
  -H "Authorization: Bearer YOUR_TOKEN"
```

## Distributed Tracing
The gateway generates a unique `traceId` (UUID v4) for each incoming request and propagates it via:
- HTTP header: `X-Trace-Id` to downstream services
- Response header: returns same `X-Trace-Id` to client
- Logging: includes traceId in all structured logs

## Error Handling
All errors are standardized to:
```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Invalid request parameters",
    "traceId": "550e8400-e29b-41d4-a716-446655440000",
    "timestamp": "2025-11-26T14:46:07Z"
  }
}
```

## Testing Strategy
- Unit tests: Route handlers, middleware (Jest)
- Integration tests: End-to-end gateway → service flows
- Load tests: JMeter test plans in `/infra/perf`

## Future Enhancements
- [ ] Implement circuit breaker pattern (e.g., Hystrix)
- [ ] Add request/response caching with Redis
- [ ] Implement GraphQL federation layer
- [ ] Add API versioning support
- [ ] WebSocket proxy for real-time events
