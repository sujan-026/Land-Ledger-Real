# Quick Test Guide - Blockchain Simulation

## Files to Check Before Running

### 1. Verify Simulator is Exported Correctly

Check `lib/blockchain-simulator.ts` exports:
```bash
grep "export" lib/blockchain-simulator.ts | grep "function"
```

Should show all these functions:
- generateTransactionHash
- generateContractAddress
- getNextBlockNumber
- generateGasData
- simulateTransactionVerification
- checkKYCStatus
- getTokenBalance
- setKYCStatusSimulated
- getPropertyFromDatabase
- simulatePurchaseTransaction
- simulateSellTransaction
- getTransactionByHash
- getNetworkInfo
- formatTxHash
- getExplorerUrl

### 2. Verify API Routes Import Correctly

Check imports:
```bash
grep "from '@/lib/blockchain-simulator'" app/api/blockchain/**/*.ts
```

Should show:
- purchase/route.ts imports: simulatePurchaseTransaction, checkKYCStatus
- sell/route.ts imports: simulateSellTransaction, checkKYCStatus, getTokenBalance
- transaction/[txHash]/route.ts imports: getTransactionByHash, getExplorerUrl

### 3. Verify KYC Route

```bash
grep "setKYCStatusSimulated" app/api/kyc/route.ts
```

Should show 2 calls (one for verified, one for rejected)

## Manual Testing Steps

### Step 1: Start Development Server

```bash
npm run dev
```

Wait for "Local: http://localhost:3000"

### Step 2: Test MetaMask Connection

1. Open http://localhost:3000
2. Click "Connect Wallet"
3. MetaMask should popup
4. Approve connection
5. Your wallet address should appear in header

**Expected**: ✅ Wallet connects, address displays

### Step 3: Test Property Purchase

1. Go to Properties page
2. Click on any property
3. Click "Invest Now"
4. Enter token amount (e.g., 10)
5. Click "Confirm Investment"

**Watch for**:
- "Submitting..." message (500ms)
- Transaction hash appears (0x...)
- "Confirming on Blockchain..." (1500ms)
- "Transaction Confirmed!" with green checkmark
- Transaction hash is clickable

**Check Browser Console**:
Should see API response like:
```json
{
  "success": true,
  "transaction": {
    "txHash": "0x7a4f3b2e...",
    "blockNumber": 5234567,
    "gasUsed": "85432",
    "gasFee": "0.002",
    "confirmations": 12,
    "status": "confirmed"
  }
}
```

### Step 4: Check Dashboard

1. Go to Dashboard
2. Should see your recent transaction
3. Verify:
   - Transaction hash displayed
   - Block number shown
   - Token amount correct
   - Status is "completed"

### Step 5: Test Transaction Lookup

1. Copy a transaction hash from dashboard
2. Go to `/api/blockchain/transaction/{txHash}` in browser
3. Should see JSON response with:
   - hash
   - blockNumber
   - gasUsed
   - gasFee
   - confirmations
   - status
   - explorerUrl

### Step 6: Check Database

Open Supabase dashboard and check `transactions` table:

Expected columns filled:
- `tx_hash`: 0x... (66 characters)
- `block_number`: Large number like 5234567
- `gas_used`: String like "85432"
- `confirmation_status`: "confirmed"
- `status`: "completed"
- `type`: "buy"
- `user_id`, `property_id`, `tokens`, `price`

## Common Issues & Solutions

### Issue: "Module not found: @/lib/blockchain-simulator"

**Solution**: 
- Check file exists at `lib/blockchain-simulator.ts`
- Restart dev server
- Check tsconfig.json has paths configured

### Issue: "cookies is not a function"

**Solution**:
- Make sure using Next.js 14+ API route format
- Import from `next/headers`
- Use `const cookieStore = cookies()`

### Issue: "Property 'tx_hash' does not exist"

**Solution**:
- Check Supabase `transactions` table has all columns
- Run database schema updates if needed
- Check column names match (snake_case in DB, camelCase in code)

### Issue: MetaMask not connecting

**Solution**:
- Check WalletProvider is in layout.tsx
- Check WalletConnect component works
- Verify NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID in .env

### Issue: Transaction fails with "User not found"

**Solution**:
- Make sure user is logged in
- Check user exists in `user` table
- Pass correct userId to API

### Issue: "Insufficient tokens available"

**Solution**:
- Check property has available_tokens > 0
- Update properties table
- Make sure token count isn't negative

## Debugging Tips

### Enable Console Logging

Add to API routes for debugging:
```typescript
console.log('Request data:', body)
console.log('Generated tx hash:', txHash)
console.log('Transaction saved:', transaction)
```

### Check Network Tab

In browser DevTools:
1. Open Network tab
2. Make a purchase
3. Look for POST to `/api/blockchain/purchase`
4. Check request payload
5. Check response data

### Check Supabase Logs

In Supabase dashboard:
1. Go to Logs
2. Filter by "API"
3. Look for recent queries
4. Check for errors

## Success Indicators

✅ No TypeScript errors
✅ Dev server starts without errors
✅ MetaMask connects successfully
✅ Purchase shows realistic transaction flow
✅ Transaction hash is generated (0x...)
✅ Dashboard displays transactions
✅ Database stores tx_hash and block_number
✅ API endpoints return blockchain-like data
✅ No actual blockchain calls made
✅ No gas fees charged

## Quick Validation Commands

```bash
# Check all simulator exports
grep "^export" lib/blockchain-simulator.ts

# Check API route imports
find app/api/blockchain -name "*.ts" -exec grep -l "blockchain-simulator" {} \;

# Check for old blockchain imports (should be none)
grep -r "from '@/lib/blockchain'" app/ --include="*.ts" --exclude-dir=node_modules

# Count simulation functions
grep -c "export.*function" lib/blockchain-simulator.ts
# Should be: 15

# Check documentation
ls -la *.md
# Should include: BLOCKCHAIN-SIMULATION.md, SIMULATION-GUIDE.md, IMPLEMENTATION-COMPLETE.md
```

## Final Checklist

Before considering implementation complete:

- [ ] Simulator file created (lib/blockchain-simulator.ts)
- [ ] All API routes updated (purchase, sell, transaction, kyc)
- [ ] Transaction button rewritten for simulation
- [ ] Blockchain files marked as reference
- [ ] Documentation created (3 .md files)
- [ ] No imports from old blockchain.ts
- [ ] No TypeScript errors
- [ ] Dev server starts successfully
- [ ] MetaMask integration works
- [ ] Purchase flow generates tx hash
- [ ] Dashboard shows transactions
- [ ] Database stores simulated data
- [ ] No actual blockchain calls
- [ ] Ready for demonstration

## Running Tests (When Ready)

If you have tests set up:

```bash
npm test
```

Expected: Tests should still pass with simulated blockchain

## Performance Check

Transaction flow should be:
- Click "Invest" → Submit (500ms) → Confirm (1500ms) → Success
- Total time: ~2 seconds
- Should feel smooth and realistic

## Ready for Demo

When all checks pass:
1. ✅ Clean console (no errors)
2. ✅ Smooth transaction flow
3. ✅ Realistic blockchain data displayed
4. ✅ Database storing correctly
5. ✅ MetaMask connecting
6. ✅ Documentation complete

**You're ready to demonstrate!** 🎉

