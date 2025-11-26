# Quick Start Guide

This guide will help you get the distributed travel system running in under 10 minutes.

## Prerequisites Check

Before starting, ensure you have:

- ✅ **Docker Desktop** installed and running
- ✅ **Node.js 18+** (`node --version`)
- ✅ **Python 3.11+** (`python --version`)
- ✅ **Git** (optional, for cloning)

## Option 1: Full Docker Stack (Recommended for Testing)

### Step 1: Clone and Configure

```bash
# Navigate to project directory
cd final-project

# Copy environment template
cp .env.example .env

# No need to modify .env for local development - defaults work fine
```

### Step 2: Start All Services

```bash
# Build and start all containers
docker-compose up --build

# Or run in detached mode
docker-compose up --build -d
```

**Wait 30-60 seconds** for all services to initialize.

### Step 3: Verify Services

Open multiple terminal windows and check health:

```bash
# API Gateway
curl http://localhost:4000/health

# User Service
curl http://localhost:4001/health

# Listings Service  
curl http://localhost:4002/health

# Booking/Billing Service
curl http://localhost:4003/health

# Analytics Service
curl http://localhost:4004/health

# AI Deals Agent
curl http://localhost:8000/health

# AI Concierge
curl http://localhost:8001/health
```

Expected response from each:
```json
{
  "status": "healthy",
  "service": "service-name",
  "timestamp": "2025-11-26T..."
}
```

### Step 4: Access Applications

- **Frontend**: http://localhost:3000
- **API Gateway**: http://localhost:4000
- **Swagger UI**: http://localhost:4000/api-docs

### Step 5: Test Basic Flows

#### Register a User
```bash
curl -X POST http://localhost:4000/api/users/register \
  -H "Content-Type: application/json" \
  -d '{
    "userId": "123-45-6789",
    "firstName": "Jane",
    "lastName": "Doe",
    "email": "jane@example.com",
    "password": "Password123!",
    "city": "San Francisco",
    "state": "CA",
    "zipCode": "94102"
  }'
```

#### Login
```bash
curl -X POST http://localhost:4000/api/users/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "jane@example.com",
    "password": "Password123!"
  }'
```

Save the returned `token` for authenticated requests.

#### Search Flights
```bash
curl "http://localhost:4000/api/listings/flights/search?from=SFO&to=NYC&date=2025-12-01&passengers=2" \
  -H "Authorization: Bearer YOUR_TOKEN"
```

---

## Option 2: Local Development (Individual Services)

### Prerequisites Installation

```bash
# Install root dependencies
npm install

# Install API Gateway dependencies
cd services/api-gateway
npm install
cd ../..

# Install User Service dependencies
cd services/user-service
npm install
npx prisma generate
cd ../..
```

### Start Infrastructure (Required)

```bash
# Start only databases and Kafka
docker-compose up mysql mongodb redis kafka zookeeper
```

### Start Services Manually

Open **separate terminal windows** for each:

#### Terminal 1: API Gateway
```bash
cd services/api-gateway
npm run dev
# Running on http://localhost:4000
```

#### Terminal 2: User Service
```bash
cd services/user-service

# Set environment variables
export DATABASE_URL="mysql://travel_user:travel_password_123@localhost:3306/travel_system"
export PORT=4001

# Run migrations (first time only)
npx prisma migrate dev

# Start service
npm run dev
```

#### Terminal 3: Listings Service
```bash
cd services/listings-service
export PORT=4002
npm run dev
```

#### Terminal 4: Booking/Billing Service
```bash
cd services/booking-billing-service
export PORT=4003
npm run dev
```

#### Terminal 5: Analytics Service
```bash
cd services/analytics-service
export PORT=4004
npm run dev
```

#### Terminal 6: AI Deals Agent
```bash
cd services/ai-deals-agent
python -m venv venv
source venv/bin/activate  # Windows: venv\Scripts\activate
pip install -r requirements.txt
uvicorn app.main:app --port 8000
```

#### Terminal 7: AI Concierge
```bash
cd services/ai-concierge
python -m venv venv
source venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --port 8001
```

#### Terminal 8: Frontend
```bash
cd frontend
npm install
npm run dev
# Access http://localhost:3000
```

---

## Troubleshooting

### Port Already in Use

```bash
# Find process using port 4000
lsof -i :4000  # macOS/Linux
netstat -ano | findstr :4000  # Windows

# Kill process
kill -9 PID  # Replace PID with actual process ID
```

### Docker Containers Won't Start

```bash
# Clean up and retry
docker-compose down -v --remove-orphans
docker-compose up --build
```

### Database Connection Errors

```bash
# Check MySQL is running
docker exec -it mysql mysql -u root -proot_password_123 -e "SHOW DATABASES;"

# Check MongoDB is running
docker exec -it mongodb mongosh --eval "db.adminCommand('ping')"
```

### Kafka Issues

```bash
# Check Kafka topics
docker exec -it kafka kafka-topics --bootstrap-server localhost:9092 --list

# Create topics manually if needed
docker exec -it kafka kafka-topics --bootstrap-server localhost:9092 --create --topic bookings.commands --partitions 3
```

### Prisma Migration Errors

```bash
cd services/user-service

# Reset database (WARNING: deletes all data)
npx prisma migrate reset

# Or create migration
npx prisma migrate dev --name init
```

---

## Next Steps

### 1. Complete TODO Items

Each service has stubbed endpoints marked with `TODO` comments. Examples:

```javascript
// TODO: Implement actual database query
// TODO: Implement Redis caching
// TODO: PublishKafka event
```

Use the READMEs in each service folder as implementation guides.

### 2. Add Real Data

Create seed scripts:

```bash
cd infra/seeds

# Run seed script (TODO: create this)
node seed-users.js
node seed-flights.js
node seed-hotels.js
```

### 3. Test Kafka Integration

```bash
# Produce test message
docker exec -it kafka kafka-console-producer --bootstrap-server localhost:9092 --topic bookings.commands

# Then type:
{"traceId": "test-123", "userId": "123-45-6789", "action": "create"}

# Consume messages
docker exec -it kafka kafka-console-consumer --bootstrap-server localhost:9092 --topic bookings.events --from-beginning
```

### 4. Set Up Monitoring

```bash
# View logs
docker-compose logs -f api-gateway
docker-compose logs -f user-service

# Monitor resource usage
docker stats
```

---

## Common Development Workflows

### Adding a New Endpoint

1. Update OpenAPI spec: `services/<service>/openapi.yaml`
2. Add route: `services/<service>/src/routes/*.js`
3. Add controller: `services/<service>/src/controllers/*.js`
4. Add validation: Update Zod/Pydantic schemas
5. Test: `npm test` or `pytest`
6. Update README: Document new endpoint

### Changing Database Schema

```bash
# For Node.js services with Prisma
cd services/user-service
# 1. Edit prisma/schema.prisma
# 2. Create migration
npx prisma migrate dev --name add_new_field
# 3. Generate client
npx prisma generate
```

### Debugging Distributed Traces

```bash
# 1. Make a request and save traceId from response header
TRACE_ID=$(curl -I http://localhost:4000/api/users/123-45-6789 | grep -i x-trace-id | awk '{print $2}')

# 2. Search logs for that traceId
docker-compose logs | grep $TRACE_ID

# 3. Query MongoDB analytics
docker exec -it mongodb mongosh travel_analytics --eval "db.clickstream.find({ traceId: '$TRACE_ID' }).pretty()"
```

---

## Production Deployment Checklist

Before deploying to production:

- [ ] Change all default passwords in `.env`
- [ ] Set `NODE_ENV=production`
- [ ] Enable HTTPS/TLS
- [ ] Configure proper JWT secrets
- [ ] Set up database backups
- [ ] Configure log aggregation
- [ ] Set up monitoring (Prometheus/Grafana)
- [ ] Configure auto-scaling
- [ ] Set up CI/CD pipeline
- [ ] Perform load testing (JMeter)
- [ ] Security audit
- [ ] Document disaster recovery plan

---

## Useful Commands

```bash
# Restart specific service
docker-compose restart user-service

# View service logs
docker-compose logs -f user-service

# Execute command in container
docker exec -it api-gateway sh

# Remove all containers and volumes
docker-compose down -v

# Check Kafka consumer groups
docker exec -it kafka kafka-consumer-groups --bootstrap-server localhost:9092 --list

# Access MySQL CLI
docker exec -it mysql mysql -u travel_user -ptravel_password_123 travel_system

# Access MongoDB CLI
docker exec -it mongodb mongosh -u mongo_user -p mongo_password_123 --authenticationDatabase admin

# Access Redis CLI
docker exec -it redis redis-cli -a redis_password_123
```

---

## Getting Help

- **Architecture questions**: `/ARCHITECTURE.md`
- **Service-specific questions**: `/services/<service-name>/README.md`
- **API documentation**: http://localhost:4000/api-docs (when running)
- **Environment setup**: `/.env.example`

---

