/**
 * REFERENCE IMPLEMENTATION - Real Blockchain Integration
 * 
 * This file contains the original blockchain integration code using ethers.js
 * and smart contracts. It is preserved for demonstration and reference purposes.
 * 
 * The actual application now uses lib/blockchain-simulator.ts which simulates
 * blockchain operations using a Next.js backend and Supabase database.
 */

import { ethers } from 'ethers'

// Contract ABI - Updated with KYC functions
export const LAND_REGISTRY_ABI = [
  // Property Management
  "function createProperty(uint256 propertyId, string memory name, string memory symbol, uint256 totalTokens, uint256 tokenPrice) external returns (address)",
  "function getProperty(uint256 propertyId) external view returns (tuple(uint256 propertyId, address tokenContract, uint256 totalTokens, uint256 availableTokens, uint256 tokenPrice, address seller, bool isActive))",
  "function deactivateProperty(uint256 propertyId) external",
  
  // Token Trading (KYC Required)
  "function purchaseTokens(uint256 propertyId, uint256 tokens) external payable",
  "function sellTokens(uint256 propertyId, uint256 tokens) external",
  "function getTokenBalance(address user, uint256 propertyId) external view returns (uint256)",
  
  // KYC Management (Admin Only)
  "function setKYCStatus(address user, bool isVerified) external",
  "function batchSetKYCStatus(address[] calldata users, bool[] calldata statuses) external",
  "function isKYCVerified(address user) external view returns (bool)",
  
  // Admin Functions
  "function updateAdmin(address newAdmin) external",
  "function withdraw() external",
  "function admin() external view returns (address)",
  
  // Events
  "event PropertyCreated(uint256 indexed propertyId, address indexed tokenContract, address indexed seller, uint256 totalTokens, uint256 tokenPrice)",
  "event TokensPurchased(uint256 indexed propertyId, address indexed buyer, uint256 tokens, uint256 totalPrice, bytes32 indexed txHash)",
  "event TokensSold(uint256 indexed propertyId, address indexed seller, uint256 tokens, uint256 totalPrice, bytes32 indexed txHash)",
  "event KYCStatusUpdated(address indexed user, bool isVerified)",
  "event PropertyDeactivated(uint256 indexed propertyId)"
]

// Get contract instance (server-side)
export function getContractInstance(privateKey?: string) {
  const contractAddress = process.env.NEXT_PUBLIC_CONTRACT_ADDRESS
  const rpcUrl = process.env.SEPOLIA_RPC_URL || process.env.POLYGON_AMOY_RPC_URL
  
  if (!contractAddress) {
    throw new Error('Contract address not configured')
  }
  
  if (!rpcUrl) {
    throw new Error('RPC URL not configured')
  }

  const provider = new ethers.JsonRpcProvider(rpcUrl)
  
  if (privateKey) {
    // For admin operations that need to write to blockchain
    const signer = new ethers.Wallet(privateKey, provider)
    return new ethers.Contract(contractAddress, LAND_REGISTRY_ABI, signer)
  }
  
  // For read-only operations
  return new ethers.Contract(contractAddress, LAND_REGISTRY_ABI, provider)
}

// Set KYC status on blockchain (admin operation)
export async function setKYCStatusOnChain(userAddress: string, isVerified: boolean) {
  try {
    const adminPrivateKey = process.env.ADMIN_PRIVATE_KEY
    
    if (!adminPrivateKey) {
      throw new Error('Admin private key not configured')
    }
    
    const contract = getContractInstance(adminPrivateKey)
    const tx = await contract.setKYCStatus(userAddress, isVerified)
    const receipt = await tx.wait()
    
    return {
      success: true,
      txHash: receipt.hash,
      blockNumber: receipt.blockNumber
    }
  } catch (error) {
    console.error('Error setting KYC status on blockchain:', error)
    throw error
  }
}

// Batch set KYC status (more gas efficient for multiple users)
export async function batchSetKYCStatusOnChain(
  userAddresses: string[], 
  statuses: boolean[]
) {
  try {
    if (userAddresses.length !== statuses.length) {
      throw new Error('Arrays length mismatch')
    }
    
    const adminPrivateKey = process.env.ADMIN_PRIVATE_KEY
    
    if (!adminPrivateKey) {
      throw new Error('Admin private key not configured')
    }
    
    const contract = getContractInstance(adminPrivateKey)
    const tx = await contract.batchSetKYCStatus(userAddresses, statuses)
    const receipt = await tx.wait()
    
    return {
      success: true,
      txHash: receipt.hash,
      blockNumber: receipt.blockNumber,
      usersUpdated: userAddresses.length
    }
  } catch (error) {
    console.error('Error batch setting KYC status:', error)
    throw error
  }
}

// Check KYC verification on blockchain
export async function checkKYCOnChain(userAddress: string): Promise<boolean> {
  try {
    const contract = getContractInstance()
    const isVerified = await contract.isKYCVerified(userAddress)
    return isVerified
  } catch (error) {
    console.error('Error checking KYC status on blockchain:', error)
    return false
  }
}

// Get property details from blockchain
export async function getPropertyFromChain(propertyId: number) {
  try {
    const contract = getContractInstance()
    const property = await contract.getProperty(propertyId)
    
    return {
      propertyId: Number(property.propertyId),
      tokenContract: property.tokenContract,
      totalTokens: Number(property.totalTokens),
      availableTokens: Number(property.availableTokens),
      tokenPrice: ethers.formatEther(property.tokenPrice),
      seller: property.seller,
      isActive: property.isActive
    }
  } catch (error) {
    console.error('Error fetching property from blockchain:', error)
    throw error
  }
}

// Get token balance from blockchain
export async function getTokenBalanceFromChain(
  userAddress: string, 
  propertyId: number
): Promise<number> {
  try {
    const contract = getContractInstance()
    const balance = await contract.getTokenBalance(userAddress, propertyId)
    return Number(balance)
  } catch (error) {
    console.error('Error fetching token balance:', error)
    return 0
  }
}

// Verify transaction on blockchain
export async function verifyTransaction(txHash: string) {
  try {
    const rpcUrl = process.env.SEPOLIA_RPC_URL || process.env.POLYGON_AMOY_RPC_URL
    
    if (!rpcUrl) {
      throw new Error('RPC URL not configured')
    }
    
    const provider = new ethers.JsonRpcProvider(rpcUrl)
    const receipt = await provider.getTransactionReceipt(txHash)
    
    if (!receipt) {
      return { confirmed: false, status: null }
    }
    
    return {
      confirmed: true,
      status: receipt.status === 1 ? 'success' : 'failed',
      blockNumber: receipt.blockNumber,
      gasUsed: receipt.gasUsed.toString()
    }
  } catch (error) {
    console.error('Error verifying transaction:', error)
    throw error
  }
}

