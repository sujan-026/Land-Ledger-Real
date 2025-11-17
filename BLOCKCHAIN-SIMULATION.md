# Blockchain Simulation Documentation

## Overview

This application simulates blockchain operations to provide a realistic Web3.0 user experience while using Web2.0 technologies (Next.js + Supabase) under the hood.

## Why Simulation?

- **No gas fees**: Users don't need ETH/MATIC for transactions
- **Instant transactions**: No waiting for block confirmations
- **Easy setup**: No blockchain deployment or configuration needed
- **Same UX**: Users see transaction hashes, block numbers, and all blockchain-like data

## How It Works

### Architecture

```
Frontend (React/Next.js)
    ↓
MetaMask (Wallet Connection Only)
    ↓
API Routes (Next.js)
    ↓
Blockchain Simulator (lib/blockchain-simulator.ts)
    ↓
Supabase Database
```

### Components

#### 1. Blockchain Simulator (`lib/blockchain-simulator.ts`)

Generates realistic blockchain data:
- Transaction hashes (0x + 64 hex characters)
- Block numbers (incrementing, realistic ranges)
- Gas fees and gas used
- Confirmation statuses
- Transaction timestamps

#### 2. API Routes

All blockchain operations go through API routes:

- **`/api/blockchain/purchase`** - Simulated token purchase
- **`/api/blockchain/sell`** - Simulated token sale  
- **`/api/blockchain/transaction/[txHash]`** - Transaction lookup
- **`/api/kyc`** - KYC verification with simulated blockchain update

#### 3. Database (Supabase)

Stores all data that would typically be on-chain:

- **`transactions`** table:
  - `tx_hash` - Generated transaction hash
  - `block_number` - Generated block number
  - `gas_used` - Simulated gas values
  - User and property references
  - Transaction details

- **`user`** table:
  - `wallet_address` - From MetaMask
  - `kyc_status` - Stored in database, shown as "on-chain"
  
- Token balances calculated from transaction history

### Transaction Flow

#### Purchase Flow

1. User clicks "Invest" button
2. MetaMask popup appears (just for wallet address, no actual transaction)
3. API route is called with purchase details
4. Simulator generates:
   - Transaction hash: `0x...`
   - Block number: `5234567`
   - Gas data: `gasUsed: 85432`, `gasFee: 0.002 ETH`
5. Data stored in Supabase
6. UI shows "Transaction Pending..." → "Confirmed!" (1-2 second delay)
7. User sees transaction hash, block number, confirmations

#### Sell Flow

Similar to purchase, but:
- Checks token balance from database
- Generates sell transaction
- Updates property availability

#### KYC Flow

1. Admin approves KYC in database
2. Simulator generates fake "blockchain verification" transaction
3. User sees "KYC Verified on Blockchain" with transaction hash
4. Status stored in database only

## What's Real vs Simulated

### Real (Actual Blockchain):
- MetaMask connection
- Wallet address
- (Nothing else touches real blockchain)

### Simulated (Looks like blockchain):
- Transaction hashes
- Block numbers
- Gas fees
- Confirmations
- Token balances
- KYC verification
- Smart contract interactions

## Reference Implementation

The `blockchain/` folder contains actual Solidity smart contracts to demonstrate:
- How property tokenization would work on-chain
- Smart contract architecture
- Security patterns
- Real blockchain integration code

These files are **NOT** used by the running application, but are kept for:
- Showing teachers/evaluators
- Demonstrating blockchain knowledge  
- Future real blockchain integration

## Key Files

| File | Purpose | Status |
|------|---------|--------|
| `lib/blockchain-simulator.ts` | **ACTIVE** - Generates blockchain data | ✅ Used |
| `lib/blockchain-reference.ts` | Reference - Real blockchain code | 📚 Demo only |
| `blockchain/contracts/LandRegistry.sol` | Reference - Smart contract | 📚 Demo only |
| `blockchain/scripts/deploy.ts` | Reference - Deployment script | 📚 Demo only |
| `hardhat.config.cjs` | Reference - Hardhat config | 📚 Demo only |

## API Endpoints

### POST `/api/blockchain/purchase`
Simulates property token purchase
- Generates transaction hash
- Updates database
- Returns blockchain-like response

### POST `/api/blockchain/sell`
Simulates token sale
- Checks balance from database
- Generates transaction hash
- Updates availability

### GET `/api/blockchain/transaction/[txHash]`
Looks up transaction by hash from database
- Returns blockchain-formatted data
- Includes block number, gas, confirmations

### PATCH `/api/kyc`
Updates KYC status
- Simulates "blockchain verification"
- Returns fake transaction hash
- Stores in database only

## Database Schema

```sql
-- Transactions table stores simulated blockchain data
CREATE TABLE transactions (
    id UUID PRIMARY KEY,
    user_id UUID REFERENCES user(id),
    property_id UUID,
    type VARCHAR(10), -- 'buy' or 'sell'
    tokens NUMERIC,
    price NUMERIC,
    status VARCHAR(20), -- 'completed', 'pending', 'failed'
    tx_hash VARCHAR(66), -- Generated transaction hash
    block_number BIGINT, -- Generated block number
    gas_used VARCHAR(50), -- Generated gas value
    confirmation_status VARCHAR(20), -- 'confirmed' or 'pending'
    created_at TIMESTAMP
);

-- User table includes wallet address
CREATE TABLE user (
    id UUID PRIMARY KEY,
    email VARCHAR,
    name VARCHAR,
    wallet_address VARCHAR(42), -- From MetaMask
    kyc_status VARCHAR(20), -- 'pending', 'verified', 'rejected'
    ...
);
```

## UI Components

### TransactionButton
Shows realistic transaction flow:
1. "Submitting..." (500ms)
2. "Confirming on Blockchain..." (1500ms)  
3. "Transaction Confirmed!" with tx hash link

### Transaction Display
- Clickable transaction hashes
- "View on Explorer" links (point to Sepolia Etherscan)
- Block numbers and confirmations
- Gas fees

## For Teachers/Evaluators

To demonstrate blockchain knowledge:

1. **Show Smart Contract** (`blockchain/contracts/LandRegistry.sol`)
   - Explain tokenization logic
   - Point out security patterns
   - Discuss KYC integration

2. **Show Deployment Script** (`blockchain/scripts/deploy.ts`)
   - Explain deployment process
   - Discuss network configuration

3. **Explain Simulation**
   - Why we simulate (no gas fees, instant)
   - How data is generated to look real
   - Database stores everything

4. **Show Blockchain File** (`lib/blockchain-reference.ts`)
   - Real integration code with ethers.js
   - How it would work with actual blockchain

## Benefits of This Approach

1. **No Costs**: No gas fees for testing/demo
2. **Fast**: Instant transactions, no network delays
3. **Realistic**: UI looks exactly like real Web3 app
4. **Demonstrable**: Can show actual blockchain knowledge via contracts
5. **Scalable**: Easy to add features without blockchain complexity

## Future: Real Blockchain Integration

To use real blockchain later:

1. Deploy contracts using `hardhat.config.cjs` and `deploy.ts`
2. Replace simulator imports with `lib/blockchain-reference.ts`
3. Configure RPC endpoints and contract addresses
4. Add gas fee management
5. Everything else stays the same!

The architecture is designed to make this transition easy.

