# Performance Testing Guide

This guide explains how to set up and run performance tests for the distributed travel system using JMeter.

## Prerequisites

- Apache JMeter 5.6+ installed ([Download](https://jmeter.apache.org/download_jmeter.cgi))
- System running (either via Docker or local development)
- Sample data seeded in databases

## Quick Start

```bash
# Navigate to performance test directory
cd infra/perf

# Run test plan (CLI mode)
jmeter -n -t travel-system-load-test.jmx -l results.jtl -e -o report/

# View HTML report
open report/index.html  # macOS
# Or navigate to infra/perf/report/index.html in browser
```

## Test Plan Overview

The test plan (`travel-system-load-test.jmx`) includes:

### Test Scenarios

1. **User Registration Flow** (10% of traffic)
   - POST /api/users/register
   - Validates response time < 500ms

2. **Login Flow** (20% of traffic)
   - POST /api/users/login
   - Extracts JWT token for subsequent requests
   - Validates response time < 200ms

3. **Search Flights** (40% of traffic)
   - GET /api/listings/flights/search
   - Parameterized queries (origin, destination, date)
   - Validates response time < 300ms
   - Tests Redis caching (should be faster on subsequent requests)

4. **Search Hotels** (20% of traffic)
   - GET /api/listings/hotels/search
   - Filter by city, star rating, price range

5. **Create Booking** (10% of traffic)
   - POST /api/bookings
   - Requires authentication
   - Validates transaction integrity

### Load Profile

| Parameter | Value | Notes |
|-----------|-------|-------|
| **Threads (Users)** | 100 | Concurrent virtual users |
| **Ramp-Up Period** | 60s | Time to start all users |
| **Loop Count** | 10 | Each user repeats flows 10 times |
| **Think Time** | 1-3s | Random delay between requests |
| **Duration** | ~20 minutes | Total test duration |

## Performance Targets

### Latency (95th percentile)

| Endpoint | Target | Warning | Critical |
|----------|--------|---------|----------|
| Health Checks | < 50ms | 100ms | 200ms |
| Authentication | < 200ms | 400ms | 800ms |
| Search Queries (cached) | < 100ms | 200ms | 500ms |
| Search Queries (uncached) | < 300ms | 600ms | 1200ms |
| Booking Creation | < 500ms | 1000ms | 2000ms |

### Throughput

- **Target**: 1000 requests/second across all services
- **Minimum**: 500 requests/second
- **Gateway**: Should handle 2000+ req/s (proxying)

### Error Rate

- **Target**: < 0.1%
- **Warning**: 0.1% - 1%
- **Critical**: > 1%

### Resource Utilization

- **CPU**: < 70% across all services
- **Memory**: < 80% of allocated memory
- **Database Connections**: < 80% of pool size

## Creating the JMeter Test Plan (TODO)

Since the `.jmx` file is binary/XML, here's how to create it:

### 1. Launch JMeter GUI

```bash
jmeter
```

### 2. Create Thread Group

- Right-click **Test Plan** → Add → Threads → Thread Group
- Name: "Travel System Users"
- Number of Threads: 100
- Ramp-up: 60
- Loop Count: 10

### 3. Add HTTP Request Defaults

- Right-click **Thread Group** → Add → Config Element → HTTP Request Defaults
- Server Name: `localhost`
- Port: `4000`
- Protocol: `http`

### 4. Add User Registration Sampler

- Right-click **Thread Group** → Add → Sampler → HTTP Request
- Name: "Register User"
- Method: POST
- Path: `/api/users/register`
- Body Data:
```json
{
  "userId": "123-45-${__Random(1000,9999)}",
  "firstName": "User${__Random(1,1000)}",
  "lastName": "Test",
  "email": "user${__threadNum}@test.com",
  "password": "Password123!",
  "city": "San Francisco",
  "state": "CA",
  "zipCode": "94102"
}
```

### 5. Add Login Sampler

- HTTP Request
- Name: "Login"
- Method: POST
- Path: `/api/users/login`
- Body Data:
```json
{
  "email": "user${__threadNum}@test.com",
  "password": "Password123!"
}
```

### 6. Extract JWT Token

- Right-click **Login** → Add → Post Processor → JSON Extractor
- Names of created variables: `authToken`
- JSON Path: `$.token`

### 7. Add Flight Search Sampler

- HTTP Request
- Name: "Search Flights"
- Method: GET
- Path: `/api/listings/flights/search`
- Parameters:
  - from: `SFO`
  - to: `${__chooseRandom(NYC,LAX,CHI,MIA)}`
  - date: `2025-12-${__Random(01,31)}`
  - passengers: `${__Random(1,4)}`

### 8. Add Authorization Header

- Right-click **Thread Group** → Add → Config Element → HTTP Header Manager
- Add Header:
  - Name: `Authorization`
  - Value: `Bearer ${authToken}`

### 9. Add Listeners

- Right-click **Thread Group** → Add → Listener → Summary Report
- Add → Listener → View Results Tree (for debugging only)
- Add → Listener → Response Time Graph
- Add → Listener → Aggregate Report

### 10. Save Test Plan

- File → Save As → `travel-system-load-test.jmx`

## Running Tests

### GUI Mode (Development)

```bash
jmeter -t travel-system-load-test.jmx
```

Use GUI mode to:
- Debug individual requests
- Verify extractors and assertions
- Tweak parameters

**⚠️ WARNING**: GUI mode consumes more resources. Use CLI for actual load tests.

### CLI Mode (Production-like)

```bash
# Run test and generate HTML report
jmeter -n \
  -t travel-system-load-test.jmx \
  -l results/$(date +%Y%m%d_%H%M%S).jtl \
  -e \
  -o report/

# View report
open report/index.html
```

### Distributed Testing (Multiple Machines)

For higher load (1000+ users):

```bash
# On server machines (multiple)
jmeter-server

# On controller machine
jmeter -n \
  -t travel-system-load-test.jmx \
  -R server1,server2,server3 \
  -l distributed-results.jtl
```

## Analyzing Results

### Key Metrics to Watch

1. **Response Time Distribution**
   - Check percentiles (90th, 95th, 99th)
   - Identify outliers

2. **Throughput Over Time**
   - Should be stable or increasing
   - Drops indicate bottlenecks

3. **Error Rate**
   - Investigate any errors > 0.1%
   - Common errors:
     - 503: Service unavailable (overload)
     - 500: Internal errors (bugs)
     - Timeouts: Slow queries or external dependencies

4. **Active Threads**
   - All threads should complete successfully
   - Check for hanging requests

### Sample Commands for Metrics

```bash
# View summary statistics
awk -F, '{sum+=$2; count++} END {print "Avg Response Time:", sum/count}' results.jtl

# Count errors
grep "false$" results.jtl | wc -l

# Peak throughput
awk -F, '{print $1}' results.jtl | sort | uniq -c | sort -nr | head -1
```

## Optimizations Based on Results

### If Response Times Are High

1. **Check Database Queries**
   ```bash
   # MySQL slow query log
   docker exec -it mysql mysql -e "SHOW FULL PROCESSLIST;"
   
   # Enable slow query log
   docker exec -it mysql mysql -e "SET GLOBAL slow_query_log = 'ON';"
   ```

2. **Verify Redis Caching**
   ```bash
   # Check cache hit rate
   docker exec -it redis redis-cli INFO stats | grep keyspace_hits
   ```

3. **Check Service CPU/Memory**
   ```bash
   docker stats
   ```

### If Error Rate Is High

1. **Check Service Logs**
   ```bash
   docker-compose logs -f api-gateway
   docker-compose logs -f user-service
   ```

2. **Check Database Connection Pools**
   - Increase pool size in Prisma/Mongoose configurations

3. **Check Kafka Consumer Lag**
   ```bash
   docker exec -it kafka kafka-consumer-groups \
     --bootstrap-server localhost:9092 \
     --group booking-billing-group \
     --describe
   ```

## Test Data Management

### Cleanup After Tests

```bash
# Clear test users from database
docker exec -it mysql mysql travel_system -e "DELETE FROM users WHERE email LIKE 'user%@test.com';"

# Clear Redis cache
docker exec -it redis redis-cli FLUSHDB

# Clear Kafka test messages (reset offsets)
docker exec -it kafka kafka-consumer-groups \
  --bootstrap-server localhost:9092 \
  --group test-group \
  --reset-offsets --to-earliest --execute --topic bookings.events
```

### Seed Test Data

```bash
# Run seed scripts before tests
node infra/seeds/seed-flights.js
node infra/seeds/seed-hotels.js
```

## Continuous Performance Testing

### CI/CD Integration (GitHub Actions)

```yaml
# .github/workflows/performance.yml
name: Performance Tests

on:
  schedule:
    - cron: '0 2 * * *'  # Daily at 2 AM
  workflow_dispatch:

jobs:
  performance:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      
      - name: Start services
        run: docker-compose up -d
      
      - name: Wait for services
        run: sleep 60
      
      - name: Run JMeter tests
        run: |
          wget https://downloads.apache.org/jmeter/binaries/apache-jmeter-5.6.tgz
          tar -xzf apache-jmeter-5.6.tgz
          apache-jmeter-5.6/bin/jmeter -n \
            -t infra/perf/travel-system-load-test.jmx \
            -l results.jtl \
            -e -o report/
      
      - name: Upload report
        uses: actions/upload-artifact@v3
        with:
          name: performance-report
          path: report/
      
      - name: Fail if P95 > 500ms
        run: |
          # Parse results and fail if SLA violated
          # TODO: Implement threshold checking
```

## Best Practices

1. **Start Small**: Begin with 10 users, then scale up
2. **Monitor Resources**: Watch CPU, memory, disk I/O during tests
3. **Test Realistic Scenarios**: Use production-like data distributions
4. **Isolate Environment**: Run tests on dedicated hardware/VMs
5. **Repeat Tests**: Run multiple times to account for variance
6. **Version Control**: Track test plans and results over time
7. **Automate**: Integrate into CI/CD pipeline

## Troubleshooting

### JMeter Out of Memory

```bash
# Increase JMeter heap size
export JVM_ARGS="-Xms2g -Xmx4g"
jmeter -n -t test.jmx ...
```

### Services Crashing During Test

```bash
# Increase Docker resources
# Edit Docker Desktop → Preferences → Resources
#   CPUs: 4+
#   Memory: 8 GB+

# Or scale services
docker-compose up --scale listings-service=3
```

### Inconsistent Results

- Clear caches between runs
- Ensure no background processes
- Use dedicated test environment
- Control network conditions

## Resources

- [JMeter Documentation](https://jmeter.apache.org/usermanual/index.html)
- [Best Practices](https://jmeter.apache.org/usermanual/best-practices.html)
- [Distributed Testing](https://jmeter.apache.org/usermanual/jmeter_distributed_testing_step_by_step.html)

---

**TODO**: Create actual `.jmx` file following steps above  
**Last Updated**: 2025-11-26
