# AI Property Valuation System - Setup & Usage Guide

This system provides AI-powered property valuations using Ollama with the Gemma model.

## Quick Setup

### 1. Install Ollama

```bash
# macOS (Homebrew)
brew install ollama

# Or download from https://ollama.ai
```

### 2. Pull the Gemma Model

```bash
ollama pull gemma3n:e4b
```

### 3. Start Ollama Service

```bash
ollama serve
```

Keep this running in a separate terminal.

### 4. Setup Python Environment

```bash
cd ai-valuation
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
```

### 5. Configure Environment

```bash
cp .env.sample .env
# Edit .env with your database credentials (already configured with your local DB)
```

### 6. Start AI Service

```bash
./start.sh
```

The Flask service will run on `http://localhost:5001`.

## Usage

### Automatic Valuation Generation

Valuations are automatically generated when:

1. **Property is created** - Triggers in `/api/properties` POST
2. **Property is updated** - Triggers in `/api/properties/[id]` PUT/PATCH  
3. **User visits valuation page** - First-time visit to `/valuation/[id]` generates if missing

### Manual Valuation Generation

#### Via API:
```bash
curl -X POST http://localhost:3000/api/valuation/generate \
  -H "Content-Type: application/json" \
  -d '{"propertyId": "your-property-uuid", "force": true}'
```

#### Via Python Script:
```bash
cd ai-valuation
python generate_valuation.py <property-id> --force
```

#### Via Admin Dashboard (TO DO):
- Navigate to admin dashboard
- Click "Generate Valuation" button for any property

### Get Existing Valuation

```bash
curl http://localhost:3000/api/valuation/<property-id>
```

## How It Works

1. **Property data** is sent to the Flask AI service
2. **Ollama model** (Gemma) analyzes the property and generates:
   - AI Score (0-100)
   - Confidence Level
   - Estimated Value & Range
   - Valuation Factors (Location, Market, Condition, etc.)
   - Market Comparisons
   - Price History
   - Risk Assessment
   - Investment Opportunities
   - Recommendations

3. **Results are stored** in PostgreSQL `property_valuations` table
4. **Frontend displays** valuation on `/valuation/[id]` page

## Valuation Data Structure

```typescript
{
  aiScore: number,            // Overall score 0-100
  confidence: number,         // Confidence 0-100%
  estimatedValue: number,     // Fair market value
  valueRange: {
    low: number,
    high: number
  },
  factors: [                  // 5+ key factors
    {
      name: string,
      score: number,
      weight: number,
      impact: string
    }
  ],
  marketComparisons: [        // Market data
    {
      type: string,
      avgPrice: number,
      count: number
    }
  ],
  priceHistory: [             // Historical trends
    {
      month: string,
      price: number
    }
  ],
  riskFactors: [              // Risk assessment
    {
      risk: string,
      level: 'Low'|'Medium'|'High',
      description: string
    }
  ],
  opportunities: string[],    // Growth opportunities
  recommendations: string[]   // Investment advice
}
```

## Troubleshooting

### Ollama Not Running
```bash
# Check if Ollama is running
curl http://localhost:11434/api/tags

# Start Ollama
ollama serve
```

### Model Not Found
```bash
# Pull the model
ollama pull gemma3n:e4b

# Verify it's installed
ollama list
```

### AI Service Not Starting
```bash
# Check logs
cd ai-valuation
python app.py

# Test Ollama connection
python ollama_client.py
```

### Valuation Generation Slow
- First generation: 30-60 seconds (model loading)
- Subsequent generations: 20-40 seconds
- This is normal for local AI models

### Database Connection Error
- Verify DATABASE_URL in `ai-valuation/.env`
- Check PostgreSQL is running
- Confirm `property_valuations` table exists

## User Redirection

After registration, users are automatically redirected to `/properties` page:

```typescript
// Response includes redirectTo
{
  success: true,
  user: {...},
  redirectTo: '/properties',
  message: 'Registration successful'
}
```

## Testing

### Test AI Service Health
```bash
curl http://localhost:5001/health
```

### Generate Test Valuation
```bash
cd ai-valuation
python ollama_client.py
```

### Test End-to-End
1. Create a property via admin
2. Wait 30-60 seconds
3. Visit `/valuation/[property-id]`
4. View AI-generated valuation

## Performance

- **Generation Time**: 30-60 seconds per property
- **Caching**: Results stored in database, regenerated only when:
  - Property is updated
  - Admin manually triggers with `force: true`
- **Non-blocking**: Property CRUD operations don't wait for valuation

## Production Considerations

1. **Scale Ollama**: Use GPU for faster generation
2. **Queue System**: Add Redis/Bull for job queue
3. **Caching**: Implement Redis caching layer
4. **Monitoring**: Add logging and metrics
5. **Rate Limiting**: Limit valuation requests per user
6. **Error Handling**: Fallback to basic valuation if AI fails

## File Locations

- **Python Service**: `/ai-valuation/`
- **Next.js API**: `/app/api/valuation/`
- **Frontend Page**: `/app/valuation/[id]/page.tsx`
- **Helper Functions**: `/lib/ai-service.ts`
- **Database Table**: `property_valuations`

## Environment Variables

Add to your `.env`:

```bash
# AI Service (optional, defaults work)
AI_SERVICE_URL=http://localhost:5001
OLLAMA_MODEL=gemma3n:e4b
AI_VALUATION_ENABLED=true
```

## Support

For issues:
1. Check AI service is running: `curl http://localhost:5001/health`
2. Check Ollama: `curl http://localhost:11434/api/tags`
3. Check logs in `ai-valuation` terminal
4. Verify database connection
5. Test with standalone script first

## Next Steps

- [ ] Add admin dashboard valuation trigger UI
- [ ] Implement valuation history (track changes over time)
- [ ] Add valuation comparison (compare multiple properties)
- [ ] Export valuation as PDF
- [ ] Email valuation reports to users

