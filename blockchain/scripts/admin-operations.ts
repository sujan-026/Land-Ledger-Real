/**
 * REFERENCE ADMIN OPERATIONS - For Demonstration Purposes
 * 
 * This script shows how admin operations would work with real blockchain.
 * Helper functions for common blockchain admin operations.
 * 
 * NOTE: The current application uses simulated blockchain operations.
 * This script is preserved for demonstration and reference purposes only.
 * 
 * Usage (if deploying to real blockchain):
 * npx hardhat run blockchain/scripts/admin-operations.ts --network sepolia
 */

import { ethers } from "hardhat";

async function main() {
  // Get the contract address from environment
  const contractAddress = process.env.NEXT_PUBLIC_CONTRACT_ADDRESS;
  
  if (!contractAddress) {
    console.error("❌ CONTRACT_ADDRESS not set in environment");
    console.log("Please set NEXT_PUBLIC_CONTRACT_ADDRESS in your .env file");
    process.exit(1);
  }

  // Connect to the deployed contract
  const LandRegistry = await ethers.getContractFactory("LandRegistry");
  const contract = LandRegistry.attach(contractAddress);

  console.log("\n🔧 Admin Operations Menu");
  console.log("=".repeat(50));
  console.log(`Contract Address: ${contractAddress}`);
  
  const [admin] = await ethers.getSigners();
  console.log(`Admin Address: ${admin.address}`);
  
  // Check if caller is admin
  const contractAdmin = await contract.admin();
  if (contractAdmin.toLowerCase() !== admin.address.toLowerCase()) {
    console.log("\n⚠️  WARNING: You are not the contract admin!");
    console.log(`Contract admin: ${contractAdmin}`);
    console.log(`Your address: ${admin.address}`);
    return;
  }

  console.log("\n✅ You are the contract admin");
  console.log("=".repeat(50));

  // Show menu of operations
  console.log("\nAvailable Operations:");
  console.log("1. Set KYC Status for User");
  console.log("2. Batch Set KYC Status");
  console.log("3. Check KYC Status");
  console.log("4. Create Test Property");
  console.log("5. View Property Details");
  console.log("6. Get Token Balance");
  console.log("7. Deactivate Property");
  console.log("8. Withdraw Contract Balance");

  // Example: Set KYC Status
  console.log("\n📋 Example Commands:\n");
  
  console.log("// Set KYC for single user:");
  console.log(`await contract.setKYCStatus("0xUserAddress", true);`);
  
  console.log("\n// Batch set KYC:");
  console.log(`await contract.batchSetKYCStatus(["0xAddr1", "0xAddr2"], [true, true]);`);
  
  console.log("\n// Create property:");
  console.log(`const tokenPrice = ethers.parseEther("0.01");`);
  console.log(`await contract.createProperty(1, "Beach Villa", "BVILLA", 1000, tokenPrice);`);
  
  console.log("\n// Check KYC status:");
  console.log(`await contract.isKYCVerified("0xUserAddress");`);
  
  console.log("\n=".repeat(50));
  console.log("✅ Contract connected successfully!");
  console.log("\nUse Hardhat console for interactive operations:");
  console.log(`npx hardhat console --network sepolia`);
}

// Helper functions you can import and use
export async function setKYCStatus(
  contractAddress: string,
  userAddress: string,
  verified: boolean
) {
  const LandRegistry = await ethers.getContractFactory("LandRegistry");
  const contract = LandRegistry.attach(contractAddress);
  
  console.log(`Setting KYC status for ${userAddress} to ${verified}...`);
  const tx = await contract.setKYCStatus(userAddress, verified);
  const receipt = await tx.wait();
  
  console.log("✅ KYC status updated!");
  console.log(`Transaction hash: ${receipt?.hash}`);
  console.log(`Block number: ${receipt?.blockNumber}`);
  
  return receipt;
}

export async function batchSetKYCStatus(
  contractAddress: string,
  userAddresses: string[],
  statuses: boolean[]
) {
  if (userAddresses.length !== statuses.length) {
    throw new Error("Address and status arrays must have same length");
  }
  
  const LandRegistry = await ethers.getContractFactory("LandRegistry");
  const contract = LandRegistry.attach(contractAddress);
  
  console.log(`Batch setting KYC for ${userAddresses.length} users...`);
  const tx = await contract.batchSetKYCStatus(userAddresses, statuses);
  const receipt = await tx.wait();
  
  console.log("✅ Batch KYC update completed!");
  console.log(`Transaction hash: ${receipt?.hash}`);
  console.log(`Gas used: ${receipt?.gasUsed.toString()}`);
  
  return receipt;
}

export async function checkKYCStatus(
  contractAddress: string,
  userAddress: string
) {
  const LandRegistry = await ethers.getContractFactory("LandRegistry");
  const contract = LandRegistry.attach(contractAddress);
  
  const isVerified = await contract.isKYCVerified(userAddress);
  console.log(`KYC Status for ${userAddress}: ${isVerified ? "✅ Verified" : "❌ Not Verified"}`);
  
  return isVerified;
}

export async function createTestProperty(
  contractAddress: string,
  propertyId: number,
  name: string,
  symbol: string,
  totalTokens: number,
  priceInEth: string
) {
  const LandRegistry = await ethers.getContractFactory("LandRegistry");
  const contract = LandRegistry.attach(contractAddress);
  
  const tokenPrice = ethers.parseEther(priceInEth);
  
  console.log(`Creating property ${propertyId}...`);
  console.log(`Name: ${name}`);
  console.log(`Symbol: ${symbol}`);
  console.log(`Total Tokens: ${totalTokens}`);
  console.log(`Price per Token: ${priceInEth} ETH`);
  
  const tx = await contract.createProperty(
    propertyId,
    name,
    symbol,
    totalTokens,
    tokenPrice
  );
  const receipt = await tx.wait();
  
  // Get the property details
  const property = await contract.getProperty(propertyId);
  
  console.log("\n✅ Property created successfully!");
  console.log(`Transaction hash: ${receipt?.hash}`);
  console.log(`Token Contract: ${property.tokenContract}`);
  
  return { receipt, property };
}

export async function getPropertyDetails(
  contractAddress: string,
  propertyId: number
) {
  const LandRegistry = await ethers.getContractFactory("LandRegistry");
  const contract = LandRegistry.attach(contractAddress);
  
  const property = await contract.getProperty(propertyId);
  
  console.log(`\n📋 Property ${propertyId} Details:`);
  console.log("=".repeat(50));
  console.log(`Token Contract: ${property.tokenContract}`);
  console.log(`Total Tokens: ${property.totalTokens}`);
  console.log(`Available Tokens: ${property.availableTokens}`);
  console.log(`Token Price: ${ethers.formatEther(property.tokenPrice)} ETH`);
  console.log(`Seller: ${property.seller}`);
  console.log(`Active: ${property.isActive}`);
  
  return property;
}

export async function getTokenBalance(
  contractAddress: string,
  userAddress: string,
  propertyId: number
) {
  const LandRegistry = await ethers.getContractFactory("LandRegistry");
  const contract = LandRegistry.attach(contractAddress);
  
  const balance = await contract.getTokenBalance(userAddress, propertyId);
  
  console.log(`Token Balance for ${userAddress}:`);
  console.log(`Property ${propertyId}: ${balance} tokens`);
  
  return balance;
}

// Run main function if executed directly
if (require.main === module) {
  main()
    .then(() => process.exit(0))
    .catch((error) => {
      console.error(error);
      process.exit(1);
    });
}

