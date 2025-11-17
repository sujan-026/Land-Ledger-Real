# AI Property Valuation Service

AI-powered property valuation using Ollama Gemma model.

## Setup

1. **Install Python dependencies**:
```bash
cd ai-valuation
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
```

2. **Configure environment**:
```bash
cp .env.example .env
# Edit .env with your configuration
```

3. **Install and start Ollama**:
```bash
# Install Ollama (if not installed)
# Visit: https://ollama.ai

# Pull the model
ollama pull gemma3n:e4b

# Start Ollama service
ollama serve
```

4. **Start the Flask service**:
```bash
./start.sh
# Or manually:
source venv/bin/activate
python app.py
```

## Usage

### Flask API Service (Recommended for production)

```bash
# Start the service
./start.sh

# Generate valuation
curl -X POST http://localhost:5001/generate \
  -H "Content-Type: application/json" \
  -d '{"property_id": "your-property-uuid"}'

# Get existing valuation
curl http://localhost:5001/valuation/your-property-uuid

# Health check
curl http://localhost:5001/health
```

### Standalone Script (Quick generation)

```bash
# Generate valuation for a property
python generate_valuation.py <property-id>

# Force regeneration
python generate_valuation.py <property-id> --force
```

## API Endpoints

### POST /generate
Generate property valuation

**Request**:
```json
{
  "property_id": "uuid",
  "force": false  // optional, regenerate even if exists
}
```

**Response**:
```json
{
  "success": true,
  "valuation_id": "uuid",
  "data": {
    "ai_score": 87,
    "confidence": 92,
    "estimated_value": 2650000,
    "value_range": {"low": 2400000, "high": 2900000},
    "factors": [...],
    "market_comparisons": [...],
    "price_history": [...],
    "risk_factors": [...],
    "opportunities": [...],
    "recommendations": [...]
  }
}
```

### GET /valuation/:property_id
Get existing valuation for property

### GET /health
Service health check

## Integration with Next.js

The service is called from Next.js API routes:
- `/api/valuation/generate` - Generates valuation
- `/api/valuation/[propertyId]` - Fetches valuation

Valuations are automatically triggered when:
1. Property is created
2. Property is updated
3. User visits `/valuation/[id]` page (if not exists)
4. Admin manually triggers regeneration

## Configuration

Edit `.env` file:

```
OLLAMA_HOST=http://localhost:11434
OLLAMA_MODEL=gemma3n:e4b
DATABASE_URL=postgresql://user:password@localhost:5432/landledger
FLASK_PORT=5001
FLASK_HOST=0.0.0.0
FLASK_DEBUG=False
```

## Troubleshooting

**Ollama not connecting**:
- Check if Ollama is running: `curl http://localhost:11434/api/tags`
- Start Ollama: `ollama serve`

**Model not found**:
- Pull the model: `ollama pull gemma3n:e4b`

**Database connection error**:
- Check DATABASE_URL in `.env`
- Verify PostgreSQL is running

**Slow generation**:
- First generation takes longer as model loads
- Subsequent generations are faster
- Average: 30-60 seconds per valuation

## Development

Run tests:
```bash
python ollama_client.py  # Test Ollama client
python generate_valuation.py test-property-id  # Test generation
```

Check service status:
```bash
curl http://localhost:5001/health
```

