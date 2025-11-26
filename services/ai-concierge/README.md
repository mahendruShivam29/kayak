# AI Concierge (FastAPI)

## Purpose
Provides AI-powered travel bundle recommendations and real-time price watch notifications via WebSocket. Accepts natural language queries and structured constraints to find optimal flight + hotel combinations.

## Architecture Layer
**Front End Service** (Professor's Conceptual Layer)

## Responsibilities
- Natural language travel intent understanding (stubbed)
- Bundle search (flight + hotel combinations) with scoring
- Create price watch rules for users
- WebSocket endpoint for real-time deal notifications
- Query listings service for available inventory
- Subscribe to scored deals from Kafka

## Technology Stack
- **Language**: Python 3.11+
- **Framework**: FastAPI
- **Validation**: Pydantic v2
- **Messaging**: aiokafka
- **WebSocket**: FastAPI native support
- **AI**: OpenAI API (stubbed)

## Owned Resources

### Databases
None (stateless service, stores watches in memory or Redis - TODO)

### Kafka Topics

#### Consumer (Listens to)
- `deals.scored` - High-value deals from AI Deals Agent
- `watches.triggers` - Watch rule matches

#### Producer (Publishes to)
- `watches.triggers` - Price alert notifications
  - Maps to professor's **"Topic-Discharge"** concept
  - Schema: `{ watchId, userId, bundleId, alertType, message, timestamp }`

## Pydantic Models

```python
from pydantic import BaseModel, Field
from typing import Optional, List, Dict
from datetime import date
from decimal import Decimal

class TravelIntent(BaseModel):
    """Natural language travel query"""
    query: str = Field(..., example="Find me a weekend trip to NYC under $800")
    userId: str
    maxBudget: Optional[Decimal] = None
    passengers: int = 1

class BundleConstraints(BaseModel):
    """Structured search constraints"""
    origin: str = Field(..., example="SFO")
    destination: str = Field(..., example="NYC")
    departureDate: date
    returnDate: date
    passengers: int = 1
    maxBudget: Decimal
    hotelStars: Optional[int] = Field(None, ge=1, le=5)
    amenities: List[str] = Field(default_factory=list)  # ["petFriendly", "nearTransit"]

class FlightOption(BaseModel):
    flightId: str
    airline: str
    departureTime: str
    arrivalTime: str
    price: Decimal
    duration: int  # minutes

class HotelOption(BaseModel):
    hotelId: str
    name: str
    starRating: int
    pricePerNight: Decimal
    amenities: List[str]

class Bundle(BaseModel):
    bundleId: str
    flight: FlightOption
    hotel: HotelOption
    totalPrice: Decimal
    fitScore: float = Field(..., ge=0, le=1)  # How well it matches constraints
    summary: str  # Natural language explanation

class WatchRule(BaseModel):
    userId: str
    bundle: Optional[Bundle] = None
    constraints: BundleConstraints
    maxPrice: Decimal
    minInventory: Optional[int] = 10
    status: str = "active"

class Quote(BaseModel):
    bundleId: str
    totalPrice: Decimal
    breakdown: Dict[str, Decimal]  # {"flight": 299.99, "hotel": 500.00}
    validUntil: str  # ISO timestamp
```

## API Endpoints

### Bundle Search
```python
@app.post("/bundles/search", response_model=List[Bundle])
async def search_bundles(
    intent: TravelIntent,
    constraints: BundleConstraints
):
    """
    Search for optimal flight + hotel bundles
    
    TODO: Implement actual search logic
    - Query listings-service for flights
    - Query listings-service for hotels
    - Combine and score bundles
    - Rank by fitScore
    """
    
    # STUBBED RESPONSE
    return [
        Bundle(
            bundleId="BDL001",
            flight=FlightOption(
                flightId="FL001",
                airline="United",
                departureTime="2025-12-01T08:00:00Z",
                arrivalTime="2025-12-01T16:30:00Z",
                price=299.99,
                duration=510
            ),
            hotel=HotelOption(
                hotelId="HTL001",
                name="Grand Hotel NYC",
                starRating=4,
                pricePerNight=150.00,
                amenities=["petFriendly", "nearTransit", "wifi"]
            ),
            totalPrice=749.99,
            fitScore=0.92,
            summary="Great value bundle: non-stop United flight + 4-star pet-friendly hotel near transit"
        )
    ]
```

### Watch Rules
```python
@app.post("/watches", response_model=dict)
async def create_watch(watch: WatchRule):
    """
    Create price watch rule
    
    TODO: Store watch rule in Redis/database
    TODO: Set up Kafka consumer to check deals against watches
    """
    
    watch_id = f"W{uuid.uuid4().hex[:8]}"
    
    # Store watch (stubbed)
    # await redis.set(f"watch:{watch_id}", watch.json())
    
    return {
        "watchId": watch_id,
        "message": "Watch created successfully",
        "status": "active"
    }

@app.get("/watches/{user_id}")
async def get_user_watches(user_id: str):
    """Get all watches for a user"""
    # TODO: Fetch from storage
    return {"watches": [], "total": 0}
```

### Quote Generation
```python
@app.get("/bundles/{bundle_id}/quote", response_model=Quote)
async def get_quote(bundle_id: str):
    """
    Generate detailed price quote for bundle
    
    TODO: Query current prices from listings-service
    TODO: Calculate taxes and fees
    """
    
    # STUBBED RESPONSE
    return Quote(
        bundleId=bundle_id,
        totalPrice=749.99,
        breakdown={
            "flight": 299.99,
            "hotel": 450.00  # 3 nights * $150
        },
        validUntil=(datetime.utcnow() + timedelta(hours=24)).isoformat()
    )
```

## WebSocket Endpoint

```python
from fastapi import WebSocket, WebSocketDisconnect
from typing import Dict

# Active WebSocket connections
active_connections: Dict[str, WebSocket] = {}

@app.websocket("/events")
async def websocket_endpoint(websocket: WebSocket):
    """
    Real-time event stream for price alerts and deal notifications
    
    Client sends: { "userId": "123-45-6789", "action": "subscribe" }
    Server sends: { "type": "price_alert", "data": { ... } }
    """
    await websocket.accept()
    
    try:
        # Receive user ID
        data = await websocket.receive_json()
        user_id = data.get("userId")
        
        # Store connection
        active_connections[user_id] = websocket
        
        # Send welcome message
        await websocket.send_json({
            "type": "connected",
            "message": f"Subscribed to events for user {user_id}"
        })
        
        # Keep connection alive
        while True:
            # Listen for Kafka events (TODO)
            # For now, just echo messages
            message = await websocket.receive_json()
            await websocket.send_json({
                "type": "echo",
                "data": message
            })
            
    except WebSocketDisconnect:
        if user_id in active_connections:
            del active_connections[user_id]
        print(f"User {user_id} disconnected")


async def broadcast_price_alert(user_id: str, alert: dict):
    """Send price alert to connected user"""
    if user_id in active_connections:
        websocket = active_connections[user_id]
        await websocket.send_json({
            "type": "price_alert",
            "data": alert
        })
```

## Kafka Integration

```python
async def consume_scored_deals():
    """
    Listen for high-value deals and check against watch rules
    """
    consumer = AIOKafkaConsumer(
        'deals.scored',
        bootstrap_servers=os.getenv('KAFKA_BOOTSTRAP_SERVERS'),
        group_id='ai-concierge-group'
    )
    
    await consumer.start()
    
    try:
        async for message in consumer:
            deal = json.loads(message.value)
            
            # Check if deal matches any watch rules (TODO)
            # matching_watches = await check_watches(deal)
            
            # Send alerts via WebSocket
            # for watch in matching_watches:
            #     await broadcast_price_alert(watch.userId, deal)
            
    finally:
        await consumer.stop()
```

## Local Development

```bash
python -m venv venv
source venv/bin/activate

pip install -r requirements.txt

uvicorn app.main:app --reload --port 8001
```

## requirements.txt

```
fastapi==0.104.1
uvicorn[standard]==0.24.0
pydantic==2.5.0
aiokafka==0.10.0
python-dotenv==1.0.0
httpx==0.25.2  # For calling listings-service
openai==1.3.0  # For future AI integration
```

## Environment Variables

```env
PYTHON_ENV=development
PORT=8001
KAFKA_BOOTSTRAP_SERVERS=kafka:9092
KAFKA_GROUP_ID=ai-concierge-group
LISTINGS_SERVICE_URL=http://listings-service:4002
OPENAI_API_KEY=sk-placeholder
```

## Example Requests

### Search Bundles
```bash
curl -X POST http://localhost:8001/bundles/search \
  -H "Content-Type: application/json" \
  -d '{
    "intent": {
      "query": "Weekend trip to NYC",
      "userId": "123-45-6789",
      "passengers": 2
    },
    "constraints": {
      "origin": "SFO",
      "destination": "NYC",
      "departureDate": "2025-12-01",
      "returnDate": "2025-12-03",
      "passengers": 2,
      "maxBudget": 1500,
      "hotelStars": 4,
      "amenities": ["petFriendly"]
    }
  }'
```

### Create Watch
```bash
curl -X POST http://localhost:8001/watches \
  -H "Content-Type: application/json" \
  -d '{
    "userId": "123-45-6789",
    "constraints": { ... },
    "maxPrice": 800,
    "minInventory": 10
  }'
```

### WebSocket Connection (JavaScript)
```javascript
const ws = new WebSocket('ws://localhost:8001/events');

ws.onopen = () => {
  ws.send(JSON.stringify({
    userId: '123-45-6789',
    action: 'subscribe'
  }));
};

ws.onmessage = (event) => {
  const data = JSON.parse(event.data);
  console.log('Received:', data);
  
  if (data.type === 'price_alert') {
    alert(`Price drop: ${data.data.message}`);
  }
};
```

## Docker

```dockerfile
FROM python:3.11-slim

WORKDIR /app

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY . .

EXPOSE 8001

CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8001"]
```

## Future Enhancements

- [ ] Integrate OpenAI for natural language understanding
- [ ] Implement bundle scoring algorithm (ML-based)
- [ ] Add Redis for watch rule persistence
- [ ] Implement bundle caching
- [ ] Add user preference learning
- [ ] Support multi-city itineraries
- [ ] Integrate with calendar APIs
- [ ] Add push notifications (Firebase)
