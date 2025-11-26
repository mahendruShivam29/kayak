# System Architecture

## Overview

This distributed travel system implements a **3-tier microservices architecture** designed for scalability, fault tolerance, and independent team development.

## Architecture Diagram Mapping

Our implementation maps to the professor's conceptual architecture as follows:

### Service Layer Mapping

| Our Service | Professor's Layer | Responsibility |
|------------|------------------|----------------|
| **API Gateway** | Front End Service | Edge routing, request validation, auth gateway |
| **User Service** | Front End Service | User profile management, authentication |
| **Listings Service** | Retrieval Service | Search & filter flights, hotels, cars |
| **Booking/Billing Service** | Transaction Service | ACID bookings, payments, billing |
| **Analytics Service** | Back End Service | Clickstream, traces, reporting |
| **AI Deals Agent** | Back End Service | Async deal processing & scoring |
| **AI Concierge** | Front End Service | Real-time AI recommendations via WebSocket |

### Kafka Topic Mapping

Our Kafka topics correspond to the professor's conceptual topics:

| Our Topic | Professor's Concept | Direction | Purpose |
|-----------|-------------------|-----------|----------|
| `bookings.commands` | **Topic-Admission** | Frontend → Backend | Booking requests from users |
| `bookings.events` | **Topic-Discharge** | Backend → Frontend | Booking confirmations/failures |
| `deals.raw` | **Topic-Admission** | External → Backend | Raw deal ingestion from providers |
| `deals.normalized` | **Topic-Intermediate** | Backend → Backend | Normalized deals for scoring |
| `deals.scored` | **Topic-Discharge** | Backend → Frontend | Scored deals ready for display |
| `analytics.clicks` | **Topic-Admission** | Frontend → Backend | User clickstream events |
| `analytics.traces` | **Topic-Intermediate** | Backend → Backend | Trace aggregation |
| `watches.triggers` | **Topic-Discharge** | Backend → Frontend | Price alerts & notifications |

## Data Architecture

### Database Separation (Critical for Distributed Systems)

We enforce **strict database ownership** to ensure loose coupling and independent scalability:

#### MySQL (ACID Transactions)
- **Owner**: `booking-billing-service`, `user-service`, `listings-service`
- **Purpose**: Transactional data requiring consistency (bookings, payments, user profiles)
- **Why MySQL**: ACID guarantees, row-level locking, foreign key constraints
- **Tables**:
  - `users` - User profiles and authentication
  - `flights`, `hotels`, `cars` - Listing inventory
  - `bookings` - Reservation records
  - `billing` - Payment transactions

#### MongoDB (Flexible Analytics)
- **Owner**: `analytics-service`
- **Purpose**: Clickstream, traces, logs, evolving event schemas
- **Why MongoDB**: Schema flexibility, horizontal scaling, time-series optimizations
- **Collections**:
  - `clickstream` - User interaction events
  - `traces` - Distributed trace records (with `traceId`)
  - `cohorts` - User cohort analysis
  - `reports` - Pre-aggregated analytics

#### SQLite (Local AI State)
- **Owner**: `ai-deals-agent`
- **Purpose**: Normalized deal entities, scoring metadata
- **Why SQLite**: Simple, embedded, no external dependencies for worker service

#### Redis (Caching Layer)
- **Shared**: All Node services
- **Purpose**: SQL query result caching, session storage
- **TTL Strategy**: 5-60 minutes depending on data volatility

### Cross-Service Data Access Rules

**❌ NEVER**: Directly query another service's database
**✅ ALWAYS**: Use REST APIs or Kafka events

Example:
- `analytics-service` needs user data → Call `GET /api/users/:id` via `user-service`
- `booking-billing-service` publishes booking event → `analytics-service` consumes via Kafka

## Distributed Tracing

### TraceId Propagation

To enable user journey visualization and debugging:

1. **Generation**: `api-gateway` generates UUID `traceId` for each incoming request
2. **HTTP Headers**: Passed via `X-Trace-Id` header to downstream services
3. **Kafka Messages**: Included in message payload:
   ```json
   {
     "traceId": "550e8400-e29b-41d4-a716-446655440000",
     "userId": "123-45-6789",
     "event": "booking.created",
     "timestamp": "2025-11-26T14:46:07Z"
   }
   ```
4. **MongoDB Storage**: `analytics-service` stores `traceId` in all documents:
   ```javascript
   {
     _id: ObjectId("..."),
     traceId: "550e8400-e29b...",
     userId: "123-45-6789",
     event: "search.flights",
     metadata: { ... }
   }
   ```

This enables:
- User journey reconstruction (`GET /analytics/traces/user/:userId`)
- Cohort analysis (`GET /analytics/traces/cohort/:cohortId`)
- Performance debugging across service boundaries

## Service Communication Patterns

### Synchronous (REST)
- **Use Case**: Real-time queries, CRUD operations
- **Examples**:
  - Frontend → API Gateway → User Service (login)
  - Listings Service → User Service (validate user exists)

### Asynchronous (Kafka)
- **Use Case**: Event-driven workflows, decoupling
- **Examples**:
  - Booking created → Analytics consumes → Log clickstream
  - Deal ingested → AI Agent normalizes → Concierge recommends

### Caching (Redis)
- **Use Case**: Reduce database load, improve latency
- **Examples**:
  - Cache `GET /flights/search?from=SFO&to=NYC` for 5 minutes
  - Cache user session tokens

## Scalability & Fault Tolerance

### Horizontal Scaling
- All services are **stateless** and can scale independently
- Docker Compose example scales:
  ```bash
  docker-compose up --scale user-service=3 --scale listings-service=2
  ```

### Failure Handling
- **Circuit Breakers**: (TODO) Implement Hystrix-like patterns
- **Retries**: Kafka consumers auto-retry with exponential backoff
- **Dead Letter Queues**: (TODO) Failed messages → `*.dlq` topics
- **Health Checks**: All services expose `/health` for orchestrator monitoring

### Database Replication
- **MySQL**: (TODO) Master-slave replication for read scaling
- **MongoDB**: (TODO) Replica set with 3 nodes
- **Redis**: (TODO) Redis Sentinel for HA

## Contract-First Development

### Why OpenAPI Specs?

1. **Parallel Development**: Frontend builds UI against specs while backend implements logic
2. **Consistency**: Codegen ensures type safety (TypeScript, Pydantic)
3. **Documentation**: Auto-generated Swagger UI for testing
4. **Versioning**: Track breaking changes via semver

### Stub Responses

Every endpoint returns **deterministic fake data** on day one:

```javascript
// Example: GET /users/:id (stubbed)
app.get('/users/:id', (req, res) => {
  res.json({
    userId: req.params.id,
    firstName: "Jane",
    lastName: "Doe",
    email: "jane.doe@example.com",
    // ... matches OpenAPI schema
  });
});
```

This allows:
- **Frontend**: Complete UI development without waiting for backend
- **Backend**: Refactor internals without breaking contracts
- **Testing**: Predictable test fixtures

## Security Considerations

### Authentication Flow
1. User logs in → `POST /api/auth/login` (via `user-service`)
2. Service returns JWT with claims: `{ userId, role, exp }`
3. Frontend stores JWT in localStorage
4. All requests include `Authorization: Bearer <token>`
5. `api-gateway` validates JWT and forwards to services

### Authorization
- **Role-Based Access Control (RBAC)**: `user`, `admin` roles
- **Service-to-Service Auth**: (TODO) Mutual TLS or shared secrets

## Performance Targets

- **Latency**: P95 < 500ms for search queries
- **Throughput**: 1000 req/s per service instance
- **Availability**: 99.9% uptime (SLA goal)

## Technology Choices Rationale

| Technology | Why? |
|-----------|------|
| **Node.js** | Non-blocking I/O, large ecosystem, team familiarity |
| **FastAPI** | High-performance async Python, excellent ML integration |
| **Kafka** | Industry-standard for event streaming, high throughput |
| **MySQL** | ACID compliance for financial transactions (billing) |
| **MongoDB** | Flexible schema for evolving analytics events |
| **Redis** | In-memory speed for caching hot data |
| **Docker** | Consistent environments, easy local development |

## Future Enhancements

- **Service Mesh**: Istio for advanced traffic management
- **Observability**: Prometheus + Grafana dashboards
- **GraphQL**: Federation layer for complex frontend queries
- **gRPC**: Internal service-to-service communication
- **CDN**: Static asset delivery via CloudFront
- **Multi-Region**: Active-active deployment across US East/West

---
