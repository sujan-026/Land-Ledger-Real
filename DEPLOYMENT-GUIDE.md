# 🚀 LandLedger Deployment & Testing Guide

This guide will walk you through deploying the smart contracts and testing your blockchain-based real estate platform with KYC verification.

## Table of Contents

1. [Prerequisites](#prerequisites)
2. [Environment Setup](#environment-setup)
3. [Getting Testnet Funds](#getting-testnet-funds)
4. [Smart Contract Deployment](#smart-contract-deployment)
5. [Testing the Platform](#testing-the-platform)
6. [KYC Workflow](#kyc-workflow)
7. [Buy/Sell Workflow](#buysell-workflow)
8. [Troubleshooting](#troubleshooting)

---

## Prerequisites

Before you begin, ensure you have:

- ✅ **Node.js** v18+ installed
- ✅ **MetaMask** wallet extension installed
- ✅ **Git** installed
- ✅ Basic understanding of blockchain and smart contracts

## Environment Setup

### 1. Clone and Install Dependencies

```bash
cd "LandLedger"
npm install
```

### 2. Configure Environment Variables

Copy the example environment file:

```bash
cp env.example .env.local
cp env.example .env
```

### 3. Set Up Required Services

#### A. **Alchemy RPC Provider** (Recommended)

1. Go to [https://www.alchemy.com/](https://www.alchemy.com/)
2. Sign up for a free account
3. Create a new app for **Ethereum Sepolia** testnet
4. Copy the HTTPS URL and add to your `.env` and `.env.local`:

```env
SEPOLIA_RPC_URL=https://eth-sepolia.g.alchemy.com/v2/YOUR-API-KEY
```

**Alternative:** You can also use [Infura](https://infura.io/) or [QuickNode](https://www.quicknode.com/)

#### B. **WalletConnect Project ID**

1. Go to [https://cloud.walletconnect.com/](https://cloud.walletconnect.com/)
2. Create a new project
3. Copy the Project ID and add to `.env.local`:

```env
NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID=your-project-id-here
```

#### C. **Supabase Database** (Already configured)

If not already set up:
1. Go to [https://supabase.com/](https://supabase.com/)
2. Create a project
3. Run the schema from `database/schema.sql`
4. Add credentials to `.env.local`:

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
```

### 4. Set Up MetaMask Wallet

#### Export Your Private Key (for deployment):

⚠️ **WARNING:** Never share your private key or commit it to version control!

1. Open MetaMask
2. Click on the three dots menu → Account Details
3. Click "Export Private Key"
4. Enter your password
5. Copy the private key

Add to `.env`:

```env
DEPLOYER_PRIVATE_KEY=your-private-key-here
ADMIN_PRIVATE_KEY=your-private-key-here
```

---

## Getting Testnet Funds

You need test ETH to deploy contracts and perform transactions.

### Sepolia Testnet Faucets:

1. **Alchemy Faucet** (Recommended)
   - URL: [https://sepoliafaucet.com/](https://sepoliafaucet.com/)
   - Requires Alchemy account
   - Gives 0.5 ETH per day

2. **Infura Faucet**
   - URL: [https://www.infura.io/faucet/sepolia](https://www.infura.io/faucet/sepolia)
   - Requires Infura account

3. **QuickNode Faucet**
   - URL: [https://faucet.quicknode.com/ethereum/sepolia](https://faucet.quicknode.com/ethereum/sepolia)

**Steps:**
1. Go to a faucet
2. Enter your MetaMask wallet address
3. Complete any verification (if required)
4. Wait for the test ETH to arrive (usually 1-2 minutes)

---

## Smart Contract Deployment

### 1. Compile the Contracts

```bash
npm run contracts:compile
```

You should see output like:
```
Compiled 5 Solidity files successfully
```

### 2. Test the Contracts (Optional but Recommended)

```bash
npm run contracts:test
```

This runs the test suite to ensure contracts work correctly.

### 3. Deploy to Sepolia Testnet

Make sure your `.env` file has:
- ✅ `DEPLOYER_PRIVATE_KEY` set
- ✅ `SEPOLIA_RPC_URL` set

Deploy the contract:

```bash
npm run contracts:deploy:local -- --network sepolia
```

**Expected Output:**

```
=== Deployment Summary ===
Network: sepolia (Chain ID: 11155111)
LandRegistry deployed to: 0xYourContractAddressHere

Please update your .env.local file with:
NEXT_PUBLIC_CONTRACT_ADDRESS=0xYourContractAddressHere
NEXT_PUBLIC_CHAIN_ID=11155111

Deployment info saved to: ./deployments.json
```

### 4. Update Environment Variables

Copy the contract address from the deployment output and add to `.env.local`:

```env
NEXT_PUBLIC_CONTRACT_ADDRESS=0xYourContractAddressHere
NEXT_PUBLIC_CHAIN_ID=11155111
```

### 5. Verify Contract on Etherscan (Optional)

To verify your contract on Etherscan:

1. Get an Etherscan API key from [https://etherscan.io/myapikey](https://etherscan.io/myapikey)
2. Add to `.env`:
   ```env
   ETHERSCAN_API_KEY=your-api-key
   ```
3. Run verification:
   ```bash
   npx hardhat verify --network sepolia <CONTRACT_ADDRESS>
   ```

---

## Testing the Platform

### 1. Start the Development Server

```bash
npm run dev
```

The app should be running at [http://localhost:3000](http://localhost:3000)

### 2. Connect Your Wallet

1. Click "Connect Wallet" button
2. Select MetaMask
3. Approve the connection
4. Make sure you're on **Sepolia Testnet** in MetaMask

---

## KYC Workflow

The platform requires KYC verification before users can buy or sell property tokens.

### How KYC Works

1. **Database Level**: User status stored in Supabase (`user.kyc_status`)
2. **Blockchain Level**: Verification status stored in smart contract (`kycVerified` mapping)
3. **API Level**: Both checks are performed before allowing transactions

### Testing KYC Verification

#### As a User:

1. Navigate to `/kyc` page
2. Upload required documents:
   - Passport / Driver's License / National ID
   - Proof of Address
3. Submit for review

#### As an Admin (Approving KYC):

You can approve KYC using the API or directly updating the blockchain:

**Option 1: Via API (updates both database and blockchain)**

```bash
curl -X PUT http://localhost:3000/api/kyc \
  -H "Content-Type: application/json" \
  -d '{
    "userId": "user-id-from-database",
    "status": "verified",
    "walletAddress": "0xUserWalletAddress"
  }'
```

**Option 2: Directly on Blockchain (using Hardhat console)**

```bash
npx hardhat console --network sepolia
```

```javascript
const LandRegistry = await ethers.getContractFactory("LandRegistry");
const contract = await LandRegistry.attach("YOUR_CONTRACT_ADDRESS");

// Set KYC status for a user
await contract.setKYCStatus("0xUserWalletAddress", true);

// Verify it worked
const isVerified = await contract.isKYCVerified("0xUserWalletAddress");
console.log("KYC Status:", isVerified); // Should print: true
```

---

## Buy/Sell Workflow

### Creating a Property (For Testing)

First, create a property token:

```bash
npx hardhat console --network sepolia
```

```javascript
const LandRegistry = await ethers.getContractFactory("LandRegistry");
const contract = await LandRegistry.attach("YOUR_CONTRACT_ADDRESS");

// Create a property
// Arguments: propertyId, name, symbol, totalTokens, tokenPrice (in wei)
const tokenPrice = ethers.parseEther("0.01"); // 0.01 ETH per token

const tx = await contract.createProperty(
  1,                          // propertyId
  "Beach Villa Token",        // name
  "BVILLA",                   // symbol
  1000,                       // totalTokens
  tokenPrice                  // tokenPrice
);

await tx.wait();
console.log("Property created!");
```

### Buying Tokens

#### Prerequisites:
- ✅ User wallet address is KYC verified on blockchain
- ✅ User has sufficient test ETH

#### Frontend Flow:

1. User browses properties at `/properties`
2. User selects a property
3. User clicks "Buy Tokens"
4. User specifies number of tokens to purchase
5. MetaMask popup appears for transaction approval
6. User approves transaction
7. Transaction is sent to blockchain
8. Frontend calls `/api/blockchain/purchase` with transaction hash
9. API verifies:
   - KYC status (database + blockchain)
   - Transaction validity
10. Transaction is recorded in database

#### Smart Contract Call:

```javascript
// In browser console or transaction component
const tokensToBuy = 10;
const propertyId = 1;
const property = await contract.getProperty(propertyId);
const totalCost = property.tokenPrice * BigInt(tokensToBuy);

// Purchase tokens (requires KYC verification)
const tx = await contract.purchaseTokens(propertyId, tokensToBuy, {
  value: totalCost
});

const receipt = await tx.wait();
console.log("Purchase successful!", receipt.hash);
```

### Selling Tokens

#### Prerequisites:
- ✅ User wallet address is KYC verified on blockchain
- ✅ User owns tokens to sell

#### Frontend Flow:

1. User goes to portfolio/dashboard
2. User sees owned property tokens
3. User clicks "Sell Tokens"
4. User specifies number of tokens to sell
5. MetaMask popup appears
6. User approves transaction
7. Frontend calls `/api/blockchain/sell` with transaction hash
8. API verifies:
   - KYC status
   - Token balance on blockchain
   - Transaction validity
9. Tokens are burned, ETH is returned to user

#### Smart Contract Call:

```javascript
const tokensToSell = 5;
const propertyId = 1;

// Sell tokens (requires KYC verification)
const tx = await contract.sellTokens(propertyId, tokensToSell);
const receipt = await tx.wait();
console.log("Sell successful!", receipt.hash);
```

---

## Checking Transaction Status

### Via Etherscan:

1. Go to [https://sepolia.etherscan.io/](https://sepolia.etherscan.io/)
2. Enter your transaction hash
3. View transaction details

### Via API:

```bash
curl http://localhost:3000/api/blockchain/transaction/<TX_HASH>
```

---

## Troubleshooting

### Issue: "KYC verification required"

**Solution:**
- Ensure the user's wallet address is verified on blockchain
- Run: `await contract.isKYCVerified("0xAddress")` to check
- If false, run admin function to set it to true

### Issue: "Insufficient funds"

**Solution:**
- Get more test ETH from faucets
- Reduce number of tokens to purchase

### Issue: "Property does not exist"

**Solution:**
- Create a property first using the Hardhat console
- Ensure propertyId matches

### Issue: "Transaction failed"

**Possible Causes:**
1. Not enough gas
2. User not KYC verified
3. Insufficient token balance (for selling)
4. Wrong network

**Solution:**
- Check MetaMask network (should be Sepolia)
- Check KYC status
- Check token balance
- Increase gas limit if needed

### Issue: "Cannot read properties of undefined (reading 'waitForCallsStatus')"

**Solution:**
- This was fixed by upgrading viem to ^2.21.1
- Run: `rm -rf node_modules package-lock.json && npm install`

---

## Testing Checklist

- [ ] Smart contract compiled successfully
- [ ] Contract deployed to Sepolia testnet
- [ ] Contract address added to `.env.local`
- [ ] Frontend connects to MetaMask
- [ ] User can submit KYC documents
- [ ] Admin can approve KYC (updates blockchain)
- [ ] Property can be created via Hardhat console
- [ ] KYC-verified user can purchase tokens
- [ ] Purchase transaction appears on Etherscan
- [ ] Purchase recorded in database
- [ ] KYC-verified user can sell tokens
- [ ] Sell transaction appears on Etherscan
- [ ] Sell recorded in database
- [ ] Non-KYC user gets rejected when trying to buy/sell

---

## Additional Resources

- **Hardhat Documentation**: [https://hardhat.org/docs](https://hardhat.org/docs)
- **Ethers.js Documentation**: [https://docs.ethers.org/](https://docs.ethers.org/)
- **OpenZeppelin Contracts**: [https://docs.openzeppelin.com/contracts](https://docs.openzeppelin.com/contracts)
- **Sepolia Testnet Explorer**: [https://sepolia.etherscan.io/](https://sepolia.etherscan.io/)

---

## Security Notes

⚠️ **Important Security Reminders:**

1. **Never** commit private keys to Git
2. **Never** share your private keys
3. **Never** use testnet private keys on mainnet
4. Always test thoroughly on testnet before mainnet
5. Consider using a hardware wallet for production
6. Implement proper access controls for admin functions
7. Audit smart contracts before mainnet deployment

---

## Next Steps

1. ✅ Complete all items in the testing checklist
2. 📝 Document any issues you encounter
3. 🔒 Consider additional security audits
4. 🌐 Plan mainnet deployment strategy
5. 📊 Set up monitoring and analytics

---

**Need Help?**

If you encounter issues not covered in this guide, check:
- Smart contract events in Etherscan
- Browser console for errors
- Server logs (`npm run dev` output)
- MetaMask transaction history

Happy testing! 🎉

