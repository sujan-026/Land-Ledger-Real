# ⚡ LandLedger - Quick Start Guide

Get your blockchain real estate platform running in 10 minutes!

## 🚀 Prerequisites

- ✅ Node.js v18+ installed
- ✅ MetaMask wallet with test ETH
- ✅ Text editor

## 📦 Step 1: Install Dependencies (2 min)

```bash
cd "LandLedger"
npm install
```

**✅ Status:** Dependencies installed successfully!

## 🔧 Step 2: Environment Setup (3 min)

### A. Copy environment template:
```bash
cp env.example .env.local
cp env.example .env
```

### B. Get Alchemy RPC URL:
1. Go to https://www.alchemy.com/
2. Create free account
3. Create app for "Ethereum Sepolia"
4. Copy HTTPS URL

### C. Get WalletConnect Project ID:
1. Go to https://cloud.walletconnect.com/
2. Create project
3. Copy Project ID

### D. Export MetaMask Private Key:
⚠️ **Use test wallet only!**
1. MetaMask → Three dots → Account Details
2. Export Private Key
3. Enter password → Copy key

### E. Update `.env.local` and `.env`:
```env
# RPC
SEPOLIA_RPC_URL=https://eth-sepolia.g.alchemy.com/v2/YOUR-KEY

# Private Keys (SAME KEY for both is fine)
DEPLOYER_PRIVATE_KEY=your-private-key-here
ADMIN_PRIVATE_KEY=your-private-key-here

# WalletConnect
NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID=your-project-id

# Chain
NEXT_PUBLIC_CHAIN_ID=11155111
```

## 💰 Step 3: Get Test ETH (2 min)

Visit: https://sepoliafaucet.com/

1. Enter your wallet address
2. Complete verification
3. Wait 1-2 minutes for ETH

## 🔗 Step 4: Deploy Contract (2 min)

```bash
# Compile
npm run contracts:compile

# Deploy to Sepolia
npm run contracts:deploy:local -- --network sepolia
```

**Output will look like:**
```
LandRegistry deployed to: 0xYourContractAddress
```

**Copy the address and add to `.env.local`:**
```env
NEXT_PUBLIC_CONTRACT_ADDRESS=0xYourContractAddress
```

## 🎯 Step 5: Start the Platform (1 min)

```bash
npm run dev
```

Open: http://localhost:3000

## ✅ Step 6: Test KYC & Trading

### A. Verify a User's KYC on Blockchain

```bash
npx hardhat console --network sepolia
```

```javascript
// In Hardhat console:
const LandRegistry = await ethers.getContractFactory("LandRegistry");
const contract = LandRegistry.attach("YOUR_CONTRACT_ADDRESS");

// Set KYC for your wallet
await contract.setKYCStatus("0xYourWalletAddress", true);

// Verify it worked
await contract.isKYCVerified("0xYourWalletAddress");
// Should return: true
```

### B. Create a Test Property

```javascript
// Still in Hardhat console:
const tokenPrice = ethers.parseEther("0.01"); // 0.01 ETH per token

await contract.createProperty(
  1,                    // propertyId
  "Test Villa",        // name
  "TVILLA",            // symbol
  1000,                // totalTokens
  tokenPrice           // price
);

// Check it was created
await contract.getProperty(1);
```

### C. Buy Tokens (In Frontend)

1. Connect wallet in browser
2. Go to property page
3. Click "Buy Tokens"
4. Approve transaction in MetaMask
5. ✅ Transaction complete!

### D. Verify Purchase on Blockchain

```javascript
// In Hardhat console:
await contract.getTokenBalance("0xYourWalletAddress", 1);
// Should show your token balance
```

## 🎉 You're Done!

Your platform is now running with:
- ✅ KYC-verified transactions
- ✅ Blockchain-secured property tokens
- ✅ Buy/sell functionality

## 🔧 Common Commands

```bash
# Development
npm run dev                                    # Start app

# Smart Contracts
npm run contracts:compile                      # Compile
npm run contracts:test                         # Test
npm run contracts:deploy:local -- --network sepolia  # Deploy

# Blockchain Console
npx hardhat console --network sepolia          # Interactive console
npx hardhat run blockchain/scripts/admin-operations.ts --network sepolia  # Admin tools
```

## 📚 Need More Details?

- **Full guide:** See `DEPLOYMENT-GUIDE.md`
- **What was fixed:** See `FIXES-SUMMARY.md`
- **Environment vars:** See `env.example`

## ⚠️ Troubleshooting

### Issue: "KYC verification required"
**Fix:** Run `setKYCStatus` in Hardhat console (see Step 6A)

### Issue: "Insufficient funds"
**Fix:** Get more test ETH from https://sepoliafaucet.com/

### Issue: "Property does not exist"
**Fix:** Create property first (see Step 6B)

### Issue: Import errors
**Fix:** Delete `node_modules` and run `npm install` again

## 🎯 Testing Checklist

- [ ] App starts without errors
- [ ] Wallet connects successfully
- [ ] User KYC verified on blockchain
- [ ] Test property created
- [ ] Can buy tokens (with KYC)
- [ ] Transaction visible on Etherscan
- [ ] Can sell tokens (with KYC)
- [ ] Non-KYC user blocked from trading

## 🔐 Security Reminders

- ✅ Only use TEST wallets for testnet
- ✅ Never commit private keys to Git
- ✅ Keep `.env` files in `.gitignore`
- ✅ Test thoroughly before mainnet

---

**Questions?** Check the full guides or smart contract comments!

**Happy Building! 🚀**

