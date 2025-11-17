'use client'

import React, { createContext, useContext, useReducer, ReactNode } from 'react'
import { Investment, Transaction, PortfolioStats } from '@/types'

interface PortfolioState {
  investments: Investment[]
  transactions: Transaction[]
  stats: PortfolioStats
  isLoading: boolean
}

type PortfolioAction = 
  | { type: 'SET_LOADING'; payload: boolean }
  | { type: 'SET_INVESTMENTS'; payload: Investment[] }
  | { type: 'ADD_INVESTMENT'; payload: Investment }
  | { type: 'UPDATE_INVESTMENT'; payload: { id: string; data: Partial<Investment> } }
  | { type: 'SET_TRANSACTIONS'; payload: Transaction[] }
  | { type: 'ADD_TRANSACTION'; payload: Transaction }
  | { type: 'SET_STATS'; payload: PortfolioStats }

interface PortfolioContextType extends PortfolioState {
  fetchPortfolio: () => Promise<void>
  addInvestment: (investment: Omit<Investment, 'id'>) => Promise<void>
  sellTokens: (propertyId: string, tokens: number) => Promise<void>
  refreshStats: () => Promise<void>
}

const PortfolioContext = createContext<PortfolioContextType | undefined>(undefined)

const portfolioReducer = (state: PortfolioState, action: PortfolioAction): PortfolioState => {
  switch (action.type) {
    case 'SET_LOADING':
      return { ...state, isLoading: action.payload }
    case 'SET_INVESTMENTS':
      return { ...state, investments: action.payload }
    case 'ADD_INVESTMENT':
      return { ...state, investments: [...state.investments, action.payload] }
    case 'UPDATE_INVESTMENT':
      return {
        ...state,
        investments: state.investments.map(inv =>
          inv.id === action.payload.id ? { ...inv, ...action.payload.data } : inv
        )
      }
    case 'SET_TRANSACTIONS':
      return { ...state, transactions: action.payload }
    case 'ADD_TRANSACTION':
      return { ...state, transactions: [action.payload, ...state.transactions] }
    case 'SET_STATS':
      return { ...state, stats: action.payload }
    default:
      return state
  }
}

const initialState: PortfolioState = {
  investments: [],
  transactions: [],
  stats: {
    totalValue: 0,
    totalInvested: 0,
    totalReturns: 0,
    returnPercentage: 0,
    properties: 0,
  },
  isLoading: false,
}

export function PortfolioProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(portfolioReducer, initialState)

  const fetchPortfolio = async () => {
    dispatch({ type: 'SET_LOADING', payload: true })
    try {
      // Get auth token and user ID from localStorage
      const token = localStorage.getItem('auth_token')
      const userData = localStorage.getItem('user_data')
      
      if (!token || !userData) {
        console.error('Not authenticated')
        dispatch({ type: 'SET_LOADING', payload: false })
        return
      }

      let userId = null
      try {
        const user = JSON.parse(userData)
        userId = user.id
      } catch (e) {
        console.error('Failed to parse user data:', e)
        dispatch({ type: 'SET_LOADING', payload: false })
        return
      }

      const headers: HeadersInit = {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
        'x-user-id': userId,
      }

      // Fetch transactions from API
      const transactionsRes = await fetch(`/api/transactions?userId=${userId}&limit=100`, { headers })
      
      if (!transactionsRes.ok) {
        throw new Error('Failed to fetch transactions')
      }

      const transactionsData = await transactionsRes.json()
      const transactions: Transaction[] = transactionsData.transactions || []

      // Calculate investments from transactions
      // Group by property and calculate totals
      const investmentMap = new Map<string, Investment>()
      
      transactions
        .filter(tx => tx.status === 'completed')
        .forEach(tx => {
          const existing = investmentMap.get(tx.propertyId)
          if (tx.type === 'buy') {
            if (existing) {
              existing.tokensOwned += tx.tokens
              existing.purchasePrice += tx.tokens * tx.price
              // Update purchase date to earliest
              if (new Date(tx.createdAt) < existing.purchaseDate) {
                existing.purchaseDate = new Date(tx.createdAt)
              }
            } else {
              investmentMap.set(tx.propertyId, {
                id: tx.id,
                userId: tx.userId,
                propertyId: tx.propertyId,
                tokensOwned: tx.tokens,
                purchasePrice: tx.tokens * tx.price,
                currentValue: tx.tokens * tx.price, // Will be updated if property data is available
                purchaseDate: new Date(tx.createdAt),
                returns: 0,
              })
            }
          } else if (tx.type === 'sell' && existing) {
            // Reduce tokens and adjust purchase price proportionally
            const sellRatio = tx.tokens / existing.tokensOwned
            existing.tokensOwned -= tx.tokens
            existing.purchasePrice -= existing.purchasePrice * sellRatio
            if (existing.tokensOwned <= 0) {
              investmentMap.delete(tx.propertyId)
            }
          }
        })

      // Fetch properties to get current values
      const propertiesRes = await fetch('/api/properties?limit=1000')
      if (propertiesRes.ok) {
        const propertiesData = await propertiesRes.json()
        const properties = propertiesData.properties || []
        
        // Update current values based on property token prices
        investmentMap.forEach((investment, propertyId) => {
          const property = properties.find((p: any) => p.id === propertyId)
          if (property) {
            investment.currentValue = investment.tokensOwned * property.tokenPrice
            investment.returns = investment.currentValue - investment.purchasePrice
          }
        })
      }

      const investments: Investment[] = Array.from(investmentMap.values())

      // Calculate stats
      const totalInvested = investments.reduce((sum, inv) => sum + inv.purchasePrice, 0)
      const totalValue = investments.reduce((sum, inv) => sum + inv.currentValue, 0)
      const totalReturns = totalValue - totalInvested
      const returnPercentage = totalInvested > 0 ? (totalReturns / totalInvested) * 100 : 0

      const stats: PortfolioStats = {
        totalValue,
        totalInvested,
        totalReturns,
        returnPercentage,
        properties: investments.length,
      }

      dispatch({ type: 'SET_INVESTMENTS', payload: investments })
      dispatch({ type: 'SET_TRANSACTIONS', payload: transactions })
      dispatch({ type: 'SET_STATS', payload: stats })
    } catch (error) {
      console.error('Failed to fetch portfolio:', error)
    } finally {
      dispatch({ type: 'SET_LOADING', payload: false })
    }
  }

  const addInvestment = async (investmentData: Omit<Investment, 'id'>) => {
    try {
      // Mock API call
      await new Promise(resolve => setTimeout(resolve, 500))
      
      const newInvestment: Investment = {
        ...investmentData,
        id: Math.random().toString(36).substring(2),
      }

      const newTransaction: Transaction = {
        id: Math.random().toString(36).substring(2),
        userId: investmentData.userId,
        propertyId: investmentData.propertyId,
        type: 'buy',
        tokens: investmentData.tokensOwned,
        price: investmentData.purchasePrice,
        status: 'completed',
        txHash: '0x' + Math.random().toString(16).substring(2),
        createdAt: new Date(),
      }

      dispatch({ type: 'ADD_INVESTMENT', payload: newInvestment })
      dispatch({ type: 'ADD_TRANSACTION', payload: newTransaction })
      
      // Refresh stats
      await refreshStats()
    } catch (error) {
      console.error('Failed to add investment:', error)
      throw error
    }
  }

  const sellTokens = async (propertyId: string, tokens: number) => {
    try {
      // Mock API call
      await new Promise(resolve => setTimeout(resolve, 500))
      
      const investment = state.investments.find(inv => inv.propertyId === propertyId)
      if (!investment) throw new Error('Investment not found')

      const updatedInvestment = {
        ...investment,
        tokensOwned: investment.tokensOwned - tokens,
      }

      const sellTransaction: Transaction = {
        id: Math.random().toString(36).substring(2),
        userId: investment.userId,
        propertyId,
        type: 'sell' as const,
        tokens,
        price: (investment.currentValue / investment.tokensOwned) * tokens,
        status: 'completed' as const,
        txHash: '0x' + Math.random().toString(16).substring(2),
        createdAt: new Date(),
      }

      dispatch({ type: 'UPDATE_INVESTMENT', payload: { id: investment.id, data: updatedInvestment } })
      dispatch({ type: 'ADD_TRANSACTION', payload: sellTransaction })
      
      // Refresh stats
      await refreshStats()
    } catch (error) {
      console.error('Failed to sell tokens:', error)
      throw error
    }
  }

  const refreshStats = async () => {
    // Calculate stats from current investments
    const totalInvested = state.investments.reduce((sum, inv) => sum + inv.purchasePrice, 0)
    const totalValue = state.investments.reduce((sum, inv) => sum + inv.currentValue, 0)
    const totalReturns = totalValue - totalInvested
    const returnPercentage = totalInvested > 0 ? (totalReturns / totalInvested) * 100 : 0

    const stats: PortfolioStats = {
      totalValue,
      totalInvested,
      totalReturns,
      returnPercentage,
      properties: state.investments.length,
    }

    dispatch({ type: 'SET_STATS', payload: stats })
  }

  const value: PortfolioContextType = {
    ...state,
    fetchPortfolio,
    addInvestment,
    sellTokens,
    refreshStats,
  }

  return <PortfolioContext.Provider value={value}>{children}</PortfolioContext.Provider>
}

export function usePortfolio() {
  const context = useContext(PortfolioContext)
  if (context === undefined) {
    throw new Error('usePortfolio must be used within a PortfolioProvider')
  }
  return context
}
