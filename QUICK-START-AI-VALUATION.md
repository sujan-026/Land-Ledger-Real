# Quick Start - AI Property Valuation System

## 🚀 Get Running in 5 Minutes

### Step 1: Install Ollama (if not installed)

```bash
# macOS
brew install ollama

# Or download from https://ollama.ai
```

### Step 2: Pull the AI Model

```bash
ollama pull gemma3n:e4b
```

This will download ~2GB. Wait for completion.

### Step 3: Start Ollama (Terminal 1)

```bash
ollama serve
```

Keep this terminal open.

### Step 4: Setup Python AI Service (Terminal 2)

```bash
# Navigate to ai-valuation folder
cd "/Users/sujanp/Desktop/AIT Projects/6th Sem Major Project/LandLedger/ai-valuation"

# Create virtual environment
python3 -m venv venv

# Activate virtual environment
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Create .env file (copy from example)
cp .env.example .env

# Start the Flask service
./start.sh
```

Keep this terminal open. You should see:
```
Starting AI Valuation Service on 0.0.0.0:5001
Ollama: http://localhost:11434
Model: gemma3n:e4b
```

### Step 5: Start Next.js (Terminal 3)

```bash
# Navigate to project root
cd "/Users/sujanp/Desktop/AIT Projects/6th Sem Major Project/LandLedger"

# Start Next.js
npm run dev
```

You should see:
```
✓ Ready in Xms
○ Local: http://localhost:3000
```

## ✅ Verify Everything is Running

Open 3 new terminals and run these commands:

```bash
# Terminal A: Test Ollama
curl http://localhost:11434/api/tags

# Terminal B: Test AI Service
curl http://localhost:5001/health

# Terminal C: Test Next.js
curl http://localhost:3000
```

All should return successful responses.

## 🎯 Test the System

### Method 1: Use Admin Dashboard (Easiest)

1. Open browser: `http://localhost:3000`
2. Login or create account
3. Navigate to: `http://localhost:3000/admin/properties`
4. Click **"Generate Valuation"** for any property
5. Wait 30-60 seconds for notification
6. Click **"View Valuation"** to see results

### Method 2: Automatic Generation

1. Create a new property (via admin or API)
2. Wait 30-60 seconds
3. Visit `/valuation/[property-id]`
4. Valuation will be displayed

### Method 3: Command Line

```bash
cd ai-valuation
source venv/bin/activate
python generate_valuation.py [property-id]
```

## 📋 What to Expect

### During Generation (30-60 seconds):
- Admin dashboard button shows "Generating..."
- AI service terminal shows Ollama activity
- Database receives the valuation when complete

### After Generation:
- Valuation appears in database
- Can be viewed at `/valuation/[property-id]`
- Contains:
  - AI Score (0-100)
  - Confidence Level
  - Estimated Value
  - 5+ Valuation Factors
  - Market Comparisons
  - Price History
  - Risk Assessment
  - Opportunities
  - Recommendations

## 🐛 Troubleshooting

### "AI service is not available"
```bash
# Check if Flask is running
curl http://localhost:5001/health

# If not, restart:
cd ai-valuation
source venv/bin/activate
./start.sh
```

### "Model not found"
```bash
# Pull the model again
ollama pull gemma3n:e4b

# Verify it's installed
ollama list
```

### "Cannot connect to Ollama"
```bash
# Check if Ollama is running
curl http://localhost:11434/api/tags

# If not, start it:
ollama serve
```

### Generation Taking Too Long
- **First generation**: 45-60 seconds (model loads into memory)
- **Subsequent generations**: 25-40 seconds
- This is normal for local AI models

### Database Error
```bash
# Verify PostgreSQL is running
psql -U sujanp -d landledger

# Check if table exists
\dt property_valuations

# If table doesn't exist, run migration:
psql -U sujanp -d landledger -f database/add_valuations_table.sql
```

## 📝 Quick Reference

### URLs
- **Next.js**: http://localhost:3000
- **Admin Dashboard**: http://localhost:3000/admin/properties
- **Valuation Page**: http://localhost:3000/valuation/[id]
- **AI Service**: http://localhost:5001
- **AI Health Check**: http://localhost:5001/health
- **Ollama**: http://localhost:11434

### API Endpoints
```bash
# Generate valuation
POST http://localhost:3000/api/valuation/generate
Body: {"propertyId": "uuid", "force": false}

# Get valuation
GET http://localhost:3000/api/valuation/[propertyId]

# Check AI service
GET http://localhost:5001/health
```

### Important Files
- **Start AI Service**: `ai-valuation/start.sh`
- **CLI Script**: `ai-valuation/generate_valuation.py`
- **Configuration**: `ai-valuation/.env`
- **Python Dependencies**: `ai-valuation/requirements.txt`

## 🎓 Demo for Teachers

### Show Them:

1. **Admin Dashboard** (`/admin/properties`)
   - Clean interface
   - Property stats
   - Generate valuation buttons

2. **Live Generation**
   - Click "Generate Valuation"
   - Show Ollama terminal (AI model working)
   - Show Flask terminal (processing)
   - Wait for completion (~45 seconds)

3. **Valuation Report** (`/valuation/[id]`)
   - AI Score and Confidence
   - Comprehensive analysis
   - Professional layout
   - Multiple factors considered

4. **Behind the Scenes**
   - Show Python code (`ai-valuation/`)
   - Show Ollama model (`ollama list`)
   - Show database (`psql -U sujanp -d landledger`)
   - Explain architecture

### Key Points to Mention:

✅ **Real AI Integration** - Using Ollama with Gemma model
✅ **Local Deployment** - No external API calls
✅ **Full Stack** - Next.js + Python + PostgreSQL + AI
✅ **Production Ready** - Error handling, caching, async operations
✅ **Comprehensive** - Multiple data points and analysis

## 📚 Next Steps

Once everything is working:

1. ✅ Read `AI-VALUATION-SETUP.md` for detailed setup info
2. ✅ Read `TESTING-GUIDE.md` for comprehensive testing
3. ✅ Read `AI-VALUATION-COMPLETE.md` for implementation details
4. ✅ Explore the code in `ai-valuation/` folder
5. ✅ Try generating valuations for all properties
6. ✅ Customize prompts in `prompt_template.py` if needed

## 🎉 You're All Set!

The AI Property Valuation System is now running. Generate some valuations and see the magic happen!

**Need Help?**
- Check service logs in each terminal
- Review documentation files
- Verify all 3 services are running
- Check database connection in `.env`

Happy valuing! 🏡✨

