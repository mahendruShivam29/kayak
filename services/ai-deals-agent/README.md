# AI Deals Agent (FastAPI)

## Purpose
Background worker service that consumes raw travel deal data from Kafka, normalizes pricing, scores deals based on value metrics, and publishes enriched deals back to Kafka for consumption by the AI Concierge service.

## Architecture Layer
**Back End Service** (Professor's Conceptual Layer)

## Responsibilities
- Consume raw deal data from external sources via Kafka
- Normalize deal pricing and attributes
- Score deals based on:
  - Price vs. 30-day median
  - Inventory availability
  - User preference tags (pet-friendly, near-transit, refundable)
- Maintain local SQLite database of normalized deals
- Publish scored deals to Kafka topics
- **No external HTTP API** (pure Kafka worker)

## Technology Stack
- **Language**: Python 3.11+
- **Framework**: FastAPI (for admin/health endpoints only)
- **ORM**: SQLModel with SQLite
- **Messaging**: aiokafka (async Kafka client)
- **Validation**: Pydantic v2

## Owned Resources

### Database (SQLite)
- `deals.db` - Normalized deal entities
  - `deals` table - Flight and hotel deals with scoring metadata

### Kafka Topics

#### Consumer (Listens to)
- `deals.raw` - Raw deal ingestion from external scrapers
  - Maps to professor's **"Topic-Admission"** concept
  - Schema: `{ dealId, dealType, sourceUrl, rawPrice, rawData }`

#### Producer (Publishes to)
- `deals.normalized` - Normalized deals
  - Maps to professor's **"Topic-Intermediate"** concept
  - Schema: `{ dealId, dealType, normalizedPrice, tags[], expiresAt }`

- `deals.scored` - Scored and ranked deals
  - Maps to professor's **"Topic-Discharge"** concept
  - Schema: `{ dealId, dealScore, fitScore, priceVsMedian, inventory }`

- `deals.tagged` - Deals with enriched metadata
  - Schema: `{ dealId, tags[], petFriendly, nearTransit, breakfastIncluded }`

## SQLModel Schema

```python
from sqlmodel import SQLModel, Field
from datetime import datetime
from decimal import Decimal
from typing import Optional, List

class Deal(SQLModel, table=True):
    __tablename__ = "deals"
    
    deal_id: str = Field(primary_key=True)
    deal_type: str  # "flight" or "hotel"
    source_url: str
    raw_price: Decimal
    normalized_price: Decimal
    tags: str  # JSON stringified array: ["petFriendly", "nearTransit"]
    deal_score: float  # 0.0 - 1.0
    price_vs_median: float  # -0.3 means 30% below median
    inventory: int
    avg_30d_price: Optional[Decimal] = None
    created_at: datetime = Field(default_factory=datetime.utcnow)
    expires_at: datetime
    
    # Deal metadata
    pet_friendly: bool = False
    near_transit: bool = False
    breakfast_included: bool = False
    refundable: bool = False
```

## Kafka Consumer Example

```python
from aiokafka import AIOKafkaConsumer, AIOKafkaProducer
import json
import asyncio

async def consume_raw_deals():
    consumer = AIOKafkaConsumer(
        'deals.raw',
        bootstrap_servers=os.getenv('KAFKA_BOOTSTRAP_SERVERS'),
        group_id='ai-deals-group',
        value_deserializer=lambda m: json.loads(m.decode('utf-8'))
    )
    
    producer = AIOKafkaProducer(
        bootstrap_servers=os.getenv('KAFKA_BOOTSTRAP_SERVERS'),
        value_serializer=lambda v: json.dumps(v).encode('utf-8')
    )
    
    await consumer.start()
    await producer.start()
    
    try:
        async for message in consumer:
            raw_deal = message.value
            
            # 1. Normalize pricing
            normalized = normalize_deal(raw_deal)
            await producer.send('deals.normalized', normalized)
            
            # 2. Score deal
            scored = score_deal(normalized)
            await producer.send('deals.scored', scored)
            
            # 3. Tag deal
            tagged = enrich_tags(scored)
            await producer.send('deals.tagged', tagged)
            
            # 4. Store in SQLite
            await save_deal_to_db(scored)
            
    finally:
        await consumer.stop()
        await producer.stop()
```

## Scoring Algorithm (Stubbed)

```python
def score_deal(deal_data: dict) -> dict:
    """
    TODO: Implement sophisticated scoring algorithm
    
    Current stub logic:
    - dealScore = weighted average of:
      - priceVsMedian (40%)
      - inventory (20%)
      - tags (40%) - pet-friendly, near-transit, etc.
    """
    
    # Placeholder scoring
    price_score = max(0, 1 + deal_data['priceVsMedian'])  # -0.3 median → 0.7 score
    inventory_score = min(1.0, deal_data['inventory'] / 100)
    tag_score = len(deal_data.get('tags', [])) * 0.2
    
    deal_score = (price_score * 0.4) + (inventory_score * 0.2) + (tag_score * 0.4)
    
    return {
        **deal_data,
        'dealScore': min(1.0, deal_score),
        'scoredAt': datetime.utcnow().isoformat()
    }
```

## FastAPI Endpoints (Admin Only)

```python
from fastapi import FastAPI, HTTPException
from sqlmodel import Session, select

app = FastAPI(title="AI Deals Agent")

@app.get("/health")
async def health():
    return {
        "status": "healthy",
        "service": "ai-deals-agent",
        "version": "1.0.0"
    }

@app.get("/admin/deals")
async def list_deals(limit: int = 100):
    """Admin endpoint to view processed deals"""
    # TODO: Query SQLite and return deals
    return {
        "deals": [],
        "total": 0,
        "message": "TODO: Implement database query"
    }

@app.post("/admin/deals/reprocess/{deal_id}")
async def reprocess_deal(deal_id: str):
    """Manually trigger deal reprocessing"""
    # TODO: Fetch deal, rescore, republish to Kafka
    return {"message": f"Reprocessing deal {deal_id}"}
```

## Local Development

```bash
# Create virtual environment
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Run service
uvicorn app.main:app --reload --port 8000
```

## requirements.txt

```
fastapi==0.104.1
uvicorn[standard]==0.24.0
sqlmodel==0.0.14
aiokafka==0.10.0
pydantic==2.5.0
python-dotenv==1.0.0
```

## Environment Variables

```env
PYTHON_ENV=development
KAFKA_BOOTSTRAP_SERVERS=kafka:9092
KAFKA_GROUP_ID=ai-deals-group
DATABASE_URL=sqlite:///./data/deals.db
LOG_LEVEL=INFO
```

## Docker

```dockerfile
FROM python:3.11-slim

WORKDIR /app

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY . .

RUN mkdir -p /app/data

EXPOSE 8000

CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
```

## Testing

```python
# tests/test_scoring.py
import pytest
from app.scoring import score_deal

def test_score_deal_below_median():
    deal = {
        'dealId': 'D001',
        'normalizedPrice': 200.00,
        'avg30dPrice': 300.00,
        'priceVsMedian': -0.33,  # 33% below median
        'inventory': 50,
        'tags': ['petFriendly', 'nearTransit']
    }
    
    scored = score_deal(deal)
    
    assert 'dealScore' in scored
    assert 0 <= scored['dealScore'] <= 1
    assert scored['dealScore'] > 0.5  # Good deal
```

## Future Enhancements

- [ ] Machine learning model for price prediction
- [ ] Historical price trend analysis
- [ ] Anomaly detection for fraudulent deals
- [ ] Integration with external deal APIs
- [ ] Real-time deal expiration monitoring
- [ ] A/B testing for scoring algorithms
