export interface User {
  id: string
  email: string
  name: string
  avatar?: string
  phone?: string
  address?: string
  city?: string
  state?: string
  zip?: string
  country?: string
  walletAddress?: string
  userRole: 'buyer' | 'seller' | 'both'
  kycStatus: 'pending' | 'verified' | 'rejected'
  isAdmin: boolean
  createdAt: Date
}

export interface Property {
  id: string
  title: string
  description: string
  location: string
  images: string[]
  totalValue: number
  tokenPrice: number
  totalTokens: number
  availableTokens: number
  expectedYield: number
  propertyType: 'residential' | 'commercial' | 'industrial'
  status: 'active' | 'sold_out' | 'coming_soon'
  features: string[]
  documents: Document[]
  createdAt: Date
}

export interface Document {
  id: string
  name: string
  type: string
  url: string
  uploadedAt: Date
}

export interface Investment {
  id: string
  userId: string
  propertyId: string
  tokensOwned: number
  purchasePrice: number
  currentValue: number
  purchaseDate: Date
  returns: number
}

export interface Transaction {
  id: string
  userId: string
  propertyId: string
  type: 'buy' | 'sell'
  tokens: number
  price: number
  status: 'pending' | 'completed' | 'failed'
  txHash?: string
  blockNumber?: number
  gasUsed?: string
  confirmationStatus?: 'pending' | 'confirmed' | 'failed'
  createdAt: Date
}

export interface BlockchainConfig {
  contractAddress: string
  chainId: number
  networkName: string
  rpcUrl: string
}

export interface KYCDocument {
  id: string
  userId: string
  type: 'passport' | 'driver_license' | 'national_id' | 'proof_of_address'
  fileName: string
  fileUrl: string
  status: 'pending' | 'approved' | 'rejected'
  uploadedAt: Date
}

export interface Suggestion {
  id: string
  userId: string
  propertyId: string
  reason: string
  confidence: number
  createdAt: Date
}

export interface TradeOrder {
  id: string
  userId: string
  propertyId: string
  type: 'buy' | 'sell'
  tokens: number
  pricePerToken: number
  totalValue: number
  status: 'open' | 'filled' | 'cancelled'
  createdAt: Date
}

export interface PortfolioStats {
  totalValue: number
  totalInvested: number
  totalReturns: number
  returnPercentage: number
  properties: number
}

export interface WishlistItem {
  id: string
  userId: string
  propertyId: string
  addedAt: Date
}
