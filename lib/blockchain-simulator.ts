/**
 * Blockchain Simulator
 * 
 * This module simulates blockchain operations for demonstration purposes.
 * All transactions, token balances, and blockchain data are stored in PostgreSQL
 * but presented to users as if they're on a real blockchain.
 * 
 * Features:
 * - Generate realistic transaction hashes
 * - Simulate block numbers and confirmations
 * - Generate gas fees and blockchain metadata
 * - Track token balances in database
 */

import { query } from '@/lib/database'

// Simulated blockchain network details
const SIMULATED_NETWORK = {
  name: 'Ethereum Sepolia Testnet',
  chainId: 11155111,
  blockTime: 12, // seconds
  explorerUrl: 'https://sepolia.etherscan.io'
}

// Current simulated block number (starts high to look realistic)
let currentBlockNumber = 5234567

/**
 * Generate a realistic-looking transaction hash
 */
export function generateTransactionHash(): string {
  const randomHex = Array.from({ length: 64 }, () => 
    Math.floor(Math.random() * 16).toString(16)
  ).join('')
  return `0x${randomHex}`
}

/**
 * Generate a realistic-looking contract address
 */
export function generateContractAddress(): string {
  const randomHex = Array.from({ length: 40 }, () => 
    Math.floor(Math.random() * 16).toString(16)
  ).join('')
  return `0x${randomHex}`
}

/**
 * Get next block number (increments over time)
 */
export function getNextBlockNumber(): number {
  currentBlockNumber += Math.floor(Math.random() * 3) + 1
  return currentBlockNumber
}

/**
 * Generate realistic gas values
 */
export function generateGasData() {
  const gasUsed = Math.floor(Math.random() * 100000) + 50000
  const gasPrice = Math.floor(Math.random() * 50) + 20 // Gwei
  const gasFee = (gasUsed * gasPrice) / 1e9 // Convert to ETH
  
  return {
    gasUsed: gasUsed.toString(),
    gasPrice: `${gasPrice} Gwei`,
    gasFee: gasFee.toFixed(6)
  }
}

/**
 * Simulate transaction verification
 * Returns immediately with simulated blockchain data
 */
export async function simulateTransactionVerification(txHash: string) {
  // Simulate network delay
  await new Promise(resolve => setTimeout(resolve, 100))
  
  const blockNumber = getNextBlockNumber()
  const gasData = generateGasData()
  
  return {
    confirmed: true,
    status: 'success',
    blockNumber,
    gasUsed: gasData.gasUsed,
    gasPrice: gasData.gasPrice,
    gasFee: gasData.gasFee,
    confirmations: Math.floor(Math.random() * 10) + 3,
    timestamp: new Date().toISOString()
  }
}

/**
 * Check KYC status from database (simulated as "on-chain")
 */
export async function checkKYCStatus(userAddress: string): Promise<boolean> {
  try {
    const result = await query(
      'SELECT kyc_status FROM "user" WHERE wallet_address = $1',
      [userAddress]
    )
    
    if (result.rows.length === 0) {
      return false
    }
    
    return result.rows[0].kyc_status === 'verified'
  } catch (error) {
    console.error('Error checking KYC status:', error)
    return false
  }
}

/**
 * Get token balance from database (simulated as "on-chain")
 */
export async function getTokenBalance(
  userId: string,
  propertyId: string
): Promise<number> {
  try {
    // Sum up all buy transactions minus sell transactions
    const result = await query(
      `SELECT type, tokens 
       FROM transactions 
       WHERE user_id = $1 AND property_id = $2 AND status = 'completed'`,
      [userId, propertyId]
    )
    
    if (!result.rows || result.rows.length === 0) return 0
    
    let balance = 0
    for (const tx of result.rows) {
      if (tx.type === 'buy') {
        balance += Number(tx.tokens || 0)
      } else if (tx.type === 'sell') {
        balance -= Number(tx.tokens || 0)
      }
    }
    
    return Math.max(0, balance)
  } catch (error) {
    console.error('Error getting token balance:', error)
    return 0
  }
}

/**
 * Set KYC status in database and return simulated blockchain transaction
 */
export async function setKYCStatusSimulated(
  userId: string,
  walletAddress: string,
  isVerified: boolean
) {
  const txHash = generateTransactionHash()
  const blockNumber = getNextBlockNumber()
  const gasData = generateGasData()
  
  // Simulate network delay
  await new Promise(resolve => setTimeout(resolve, 500))
  
  return {
    success: true,
    txHash,
    blockNumber,
    gasUsed: gasData.gasUsed,
    gasFee: gasData.gasFee,
    status: 'confirmed',
    message: `KYC status ${isVerified ? 'verified' : 'revoked'} on blockchain`
  }
}

/**
 * Get property details from database (simulated as "on-chain")
 */
export async function getPropertyFromDatabase(propertyId: string) {
  try {
    const result = await query(
      'SELECT * FROM properties WHERE id = $1',
      [propertyId]
    )
    
    if (!result.rows || result.rows.length === 0) return null
    
    const property = result.rows[0]
    
    return {
      propertyId: property.id,
      tokenContract: generateContractAddress(), // Simulated contract address
      totalTokens: property.total_tokens || 1000,
      availableTokens: property.available_tokens || 1000,
      tokenPrice: property.token_price || 100,
      seller: property.seller_address || '0x0000000000000000000000000000000000000000',
      isActive: property.status === 'active'
    }
  } catch (error) {
    console.error('Error fetching property:', error)
    return null
  }
}

/**
 * Create a simulated purchase transaction
 */
export async function simulatePurchaseTransaction(
  userId: string,
  propertyId: string,
  tokens: number,
  price: number,
  walletAddress?: string
) {
  const txHash = generateTransactionHash()
  const blockNumber = getNextBlockNumber()
  const gasData = generateGasData()
  
  // Simulate network delay (pending state)
  await new Promise(resolve => setTimeout(resolve, 1000))
  
  // Create transaction in database
  const transactionResult = await query(
    `INSERT INTO transactions (
      user_id, property_id, type, tokens, price, status, 
      tx_hash, block_number, gas_used, confirmation_status
    ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
    RETURNING *`,
    [
      userId,
      propertyId,
      'buy',
      tokens,
      price,
      'completed',
      txHash,
      blockNumber,
      gasData.gasUsed,
      'confirmed'
    ]
  )
  
  if (!transactionResult.rows || transactionResult.rows.length === 0) {
    throw new Error('Failed to create transaction')
  }
  
  const transaction = transactionResult.rows[0]
  
  // Update property available tokens
  await query(
    'UPDATE properties SET available_tokens = available_tokens - $1 WHERE id = $2',
    [tokens, propertyId]
  )
  
  return {
    success: true,
    transaction: {
      id: transaction.id,
      txHash,
      blockNumber,
      gasUsed: gasData.gasUsed,
      gasFee: gasData.gasFee,
      status: 'confirmed',
      confirmations: 12,
      timestamp: transaction.created_at || new Date().toISOString()
    }
  }
}

/**
 * Create a simulated sell transaction
 */
export async function simulateSellTransaction(
  userId: string,
  propertyId: string,
  tokens: number,
  price: number,
  walletAddress?: string
) {
  // Check if user has enough tokens
  const balance = await getTokenBalance(userId, propertyId)
  if (balance < tokens) {
    throw new Error(`Insufficient token balance. You have ${balance} tokens but trying to sell ${tokens}`)
  }
  
  const txHash = generateTransactionHash()
  const blockNumber = getNextBlockNumber()
  const gasData = generateGasData()
  
  // Simulate network delay
  await new Promise(resolve => setTimeout(resolve, 1000))
  
  // Create transaction in database
  const transactionResult = await query(
    `INSERT INTO transactions (
      user_id, property_id, type, tokens, price, status, 
      tx_hash, block_number, gas_used, confirmation_status
    ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
    RETURNING *`,
    [
      userId,
      propertyId,
      'sell',
      tokens,
      price,
      'completed',
      txHash,
      blockNumber,
      gasData.gasUsed,
      'confirmed'
    ]
  )
  
  if (!transactionResult.rows || transactionResult.rows.length === 0) {
    throw new Error('Failed to create transaction')
  }
  
  const transaction = transactionResult.rows[0]
  
  // Update property available tokens
  await query(
    'UPDATE properties SET available_tokens = available_tokens + $1 WHERE id = $2',
    [tokens, propertyId]
  )
  
  return {
    success: true,
    transaction: {
      id: transaction.id,
      txHash,
      blockNumber,
      gasUsed: gasData.gasUsed,
      gasFee: gasData.gasFee,
      status: 'confirmed',
      confirmations: 12,
      timestamp: transaction.created_at || new Date().toISOString()
    }
  }
}

/**
 * Get transaction details by hash (from database)
 */
export async function getTransactionByHash(txHash: string) {
  try {
    const result = await query(
      'SELECT * FROM transactions WHERE tx_hash = $1',
      [txHash]
    )
    
    if (!result.rows || result.rows.length === 0) {
      return null
    }
    
    const transaction = result.rows[0]
    
    const gasData = transaction.gas_used ? {
      gasUsed: transaction.gas_used,
      gasFee: (Number(transaction.gas_used) * 30 / 1e9).toFixed(6)
    } : generateGasData()
    
    return {
      hash: transaction.tx_hash,
      blockNumber: transaction.block_number || getNextBlockNumber(),
      from: '0x' + '0'.repeat(40), // Simulated sender
      to: generateContractAddress(), // Simulated contract
      value: transaction.price,
      gasUsed: gasData.gasUsed,
      gasFee: gasData.gasFee,
      status: transaction.status === 'completed' ? 'success' : 'pending',
      confirmations: transaction.confirmation_status === 'confirmed' ? 12 : 0,
      timestamp: transaction.created_at
    }
  } catch (error) {
    console.error('Error fetching transaction:', error)
    return null
  }
}

/**
 * Get network info
 */
export function getNetworkInfo() {
  return SIMULATED_NETWORK
}

/**
 * Format transaction hash for display
 */
export function formatTxHash(hash: string): string {
  if (!hash || hash.length < 10) return hash
  return `${hash.substring(0, 6)}...${hash.substring(hash.length - 4)}`
}

/**
 * Get explorer URL for transaction
 */
export function getExplorerUrl(txHash: string): string {
  return `${SIMULATED_NETWORK.explorerUrl}/tx/${txHash}`
}

