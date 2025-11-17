# AI Valuation System - Testing Guide

This guide will help you test all the valuation triggers and functionality.

## Prerequisites

Before testing, ensure all services are running:

```bash
# Terminal 1: PostgreSQL (should already be running)
# Check with:
psql -U sujanp -d landledger

# Terminal 2: Ollama
ollama serve

# Terminal 3: AI Valuation Service
cd ai-valuation
source venv/bin/activate
./start.sh

# Terminal 4: Next.js Application
npm run dev
```

## Test 1: Service Health Checks

### Verify All Services Are Running

```bash
# Test PostgreSQL
psql -U sujanp -d landledger -c "SELECT COUNT(*) FROM property_valuations;"

# Test Ollama
curl http://localhost:11434/api/tags

# Test AI Service
curl http://localhost:5001/health

# Test Next.js
curl http://localhost:3000
```

**Expected Results**:
- PostgreSQL: Returns count (0 initially)
- Ollama: Returns list of installed models (should include gemma3n:e4b)
- AI Service: Returns `{"status":"ok","ollama_connected":true,"model_available":true}`
- Next.js: Returns HTML page

## Test 2: Automatic Valuation on Property Creation

### Steps:

1. Open your browser to `http://localhost:3000`
2. Login as admin or create an account
3. Navigate to `/admin/properties` or use API directly
4. Create a new property using API:

```bash
curl -X POST http://localhost:3000/api/properties \
  -H "Content-Type: application/json" \
  -d '{
    "title": "Test Property for Valuation",
    "description": "Testing automatic valuation generation",
    "location": "San Francisco, CA",
    "totalValue": 2500000,
    "tokenPrice": 250,
    "totalTokens": 10000,
    "availableTokens": 10000,
    "expectedYield": 8.5,
    "propertyType": "residential",
    "status": "active"
  }'
```

5. Note the property ID from the response
6. Wait 30-60 seconds for valuation to generate
7. Check the database:

```bash
psql -U sujanp -d landledger -c "SELECT property_id, ai_score, confidence FROM property_valuations ORDER BY created_at DESC LIMIT 1;"
```

8. Visit `http://localhost:3000/valuation/[property-id]`

**Expected Results**:
- Property created successfully
- Valuation generation triggered in background (check AI service terminal logs)
- After 30-60 seconds, valuation appears in database
- Valuation page shows AI-generated data

## Test 3: Automatic Valuation on Property Update

### Steps:

1. Use an existing property ID (or one from Test 2)
2. Update the property:

```bash
curl -X PUT http://localhost:3000/api/properties/[property-id] \
  -H "Content-Type: application/json" \
  -d '{
    "title": "Updated Test Property",
    "description": "Updated description to trigger revaluation",
    "location": "San Francisco, CA",
    "totalValue": 2750000,
    "tokenPrice": 275,
    "totalTokens": 10000,
    "availableTokens": 9000,
    "expectedYield": 9.0,
    "propertyType": "residential",
    "status": "active"
  }'
```

3. Wait 30-60 seconds
4. Check database for new valuation:

```bash
psql -U sujanp -d landledger -c "SELECT property_id, ai_score, confidence, updated_at FROM property_valuations WHERE property_id = '[property-id]' ORDER BY updated_at DESC;"
```

**Expected Results**:
- Property updated successfully
- New valuation generation triggered with `force: true`
- Valuation regenerated with updated property data
- Updated valuation shows different values based on property changes

## Test 4: On-Demand Valuation (First Visit)

### Steps:

1. Create a property without waiting for automatic valuation
2. Immediately visit `http://localhost:3000/valuation/[property-id]`
3. Observe the "Generating AI Valuation..." screen
4. Wait for completion (page will poll every 5 seconds)

**Expected Results**:
- Valuation page shows generating state with progress bar
- After 30-60 seconds, valuation appears
- Page automatically updates when complete

## Test 5: Manual Valuation from Admin Dashboard

### Steps:

1. Navigate to `http://localhost:3000/admin/properties`
2. Find any property in the list
3. Click "Generate Valuation" button
4. Wait for notification

**Expected Results**:
- Button shows "Generating..." state
- After generation, alert shows success or "already exists" message
- If exists, use "Force Regenerate" button instead

## Test 6: Force Regenerate Valuation

### Steps:

1. Navigate to `http://localhost:3000/admin/properties`
2. Find a property with existing valuation
3. Click "Force Regenerate" button
4. Wait for notification
5. Check database:

```bash
psql -U sujanp -d landledger -c "SELECT property_id, ai_score, confidence, updated_at FROM property_valuations WHERE property_id = '[property-id]' ORDER BY updated_at DESC LIMIT 2;"
```

**Expected Results**:
- New valuation generated (even if one exists)
- `updated_at` timestamp changes
- Valuation data may differ from previous

## Test 7: User Registration Redirect

### Steps:

1. Logout (if logged in)
2. Click "Sign Up" in header
3. Fill in registration form
4. Submit

**Expected Results**:
- User created successfully
- Automatically redirected to `/properties` page

## Test 8: Admin User Creation Redirect

### Steps:

1. As admin, navigate to `/users`
2. Create a new user using API:

```bash
curl -X POST http://localhost:3000/api/users \
  -H "Content-Type: application/json" \
  -d '{
    "email": "newuser@example.com",
    "name": "New Test User",
    "password": "password123",
    "userRole": "buyer"
  }'
```

**Expected Results**:
- Response includes `redirectTo: '/properties'`
- Admin informed user should visit properties page

## Test 9: Valuation API Direct Test

### Generate Valuation:

```bash
curl -X POST http://localhost:3000/api/valuation/generate \
  -H "Content-Type: application/json" \
  -d '{"propertyId": "[property-id]", "force": false}'
```

### Get Valuation:

```bash
curl http://localhost:3000/api/valuation/[property-id]
```

**Expected Results**:
- Generate endpoint returns success with valuation_id
- Get endpoint returns full valuation data
- Second generate call (without force) returns cached message

## Test 10: Python CLI Script

### Steps:

```bash
cd ai-valuation
source venv/bin/activate
python generate_valuation.py [property-id]
```

**Expected Results**:
- Script connects to Ollama
- Generates valuation
- Saves to database
- Shows progress in terminal

## Test 11: Error Handling

### Test Without Ollama Running:

1. Stop Ollama service
2. Try to generate valuation
3. Should see service unavailable error

### Test Without AI Service Running:

1. Stop AI service (Flask)
2. Try to generate valuation
3. Should see service unavailable error

### Test With Invalid Property ID:

```bash
curl -X POST http://localhost:3000/api/valuation/generate \
  -H "Content-Type: application/json" \
  -d '{"propertyId": "00000000-0000-0000-0000-000000000000"}'
```

**Expected Results**:
- Appropriate error messages returned
- System doesn't crash
- Services remain available

## Test 12: Performance Test

### Generate Multiple Valuations:

```bash
# Create 3 properties quickly
for i in 1 2 3; do
  curl -X POST http://localhost:3000/api/properties \
    -H "Content-Type: application/json" \
    -d "{
      \"title\": \"Performance Test Property $i\",
      \"description\": \"Testing performance\",
      \"location\": \"Test City\",
      \"totalValue\": 1000000,
      \"tokenPrice\": 100,
      \"totalTokens\": 10000,
      \"availableTokens\": 10000,
      \"expectedYield\": 8,
      \"propertyType\": \"residential\",
      \"status\": \"active\"
    }"
done
```

**Expected Results**:
- All 3 properties created immediately
- Valuations generated in background
- No blocking or delays
- All complete within 2-3 minutes

## Test 13: Database Verification

### Check All Valuations:

```sql
-- Connect to database
psql -U sujanp -d landledger

-- View all valuations
SELECT 
    pv.id,
    p.title,
    pv.ai_score,
    pv.confidence,
    pv.estimated_value,
    pv.created_at
FROM property_valuations pv
JOIN properties p ON p.id = pv.property_id
ORDER BY pv.created_at DESC;

-- Check valuation details
SELECT 
    property_id,
    ai_score,
    confidence,
    estimated_value,
    array_length(opportunities, 1) as num_opportunities,
    array_length(recommendations, 1) as num_recommendations
FROM property_valuations
ORDER BY created_at DESC
LIMIT 5;
```

**Expected Results**:
- All generated valuations present
- Data structure matches schema
- JSONB fields contain valid data

## Test 14: Frontend Display Test

### Steps:

1. Navigate to `/valuation/[property-id]` for a property with valuation
2. Verify all sections display:
   - AI Score and Confidence
   - Estimated Value and Range
   - Valuation Factors (5+)
   - Market Comparisons (3)
   - Price History (6 months)
   - Risk Factors (3-5)
   - Opportunities (4-6)
   - Recommendations (3-5)

**Expected Results**:
- All data displays correctly
- Charts and visualizations render
- No errors in console
- Page is responsive on mobile

## Test 15: Concurrent Generation Test

### Steps:

1. Open admin dashboard in 3 different browser tabs
2. Click "Generate Valuation" for same property in all tabs simultaneously
3. Observe behavior

**Expected Results**:
- Only one valuation generated
- Database constraint prevents duplicates
- All tabs eventually show same valuation

## Common Issues & Solutions

### Issue: Valuation Not Generating
**Solution**: Check AI service logs, ensure Ollama is running

### Issue: Slow Generation
**Solution**: Normal for first run (model loading), subsequent should be faster

### Issue: Empty Valuation Data
**Solution**: Check prompt_template.py, verify Ollama response format

### Issue: Database Error
**Solution**: Verify property_valuations table exists, check connection

### Issue: API Timeout
**Solution**: Increase timeout in fetch calls, Ollama might be slow

## Success Criteria

All tests should pass with:
- ✅ All services running without errors
- ✅ Valuations generated in 30-60 seconds
- ✅ Data stored correctly in database
- ✅ Frontend displays all valuation data
- ✅ Automatic triggers work on create/update
- ✅ Manual triggers work from admin dashboard
- ✅ Error handling works gracefully
- ✅ User redirects work as expected

## Monitoring During Development

Watch these terminals while testing:

1. **AI Service Terminal** - See generation requests and Ollama responses
2. **Next.js Terminal** - See API route calls
3. **Ollama Terminal** - See model activity
4. **Browser Console** - See frontend logs

## Next Steps After Testing

Once all tests pass:
1. Document any issues found
2. Adjust prompt_template.py if needed for better results
3. Consider adding more valuation factors
4. Optimize generation time if needed
5. Add user notifications when valuation is ready
6. Consider batch generation for multiple properties

Happy testing! 🚀

