'use client'

import React, { createContext, useContext, useReducer, useCallback, ReactNode } from 'react'
import { WishlistItem } from '@/types'

interface WishlistState {
  items: WishlistItem[]
  isLoading: boolean
}

type WishlistAction = 
  | { type: 'SET_LOADING'; payload: boolean }
  | { type: 'SET_ITEMS'; payload: WishlistItem[] }
  | { type: 'ADD_ITEM'; payload: WishlistItem }
  | { type: 'REMOVE_ITEM'; payload: string }

interface WishlistContextType extends WishlistState {
  fetchWishlist: () => Promise<void>
  addToWishlist: (propertyId: string) => Promise<void>
  removeFromWishlist: (propertyId: string) => Promise<void>
  isInWishlist: (propertyId: string) => boolean
}

const WishlistContext = createContext<WishlistContextType | undefined>(undefined)

const wishlistReducer = (state: WishlistState, action: WishlistAction): WishlistState => {
  switch (action.type) {
    case 'SET_LOADING':
      return { ...state, isLoading: action.payload }
    case 'SET_ITEMS':
      return { ...state, items: action.payload }
    case 'ADD_ITEM':
      return { ...state, items: [...state.items, action.payload] }
    case 'REMOVE_ITEM':
      return { 
        ...state, 
        items: state.items.filter(item => item.propertyId !== action.payload) 
      }
    default:
      return state
  }
}

const initialState: WishlistState = {
  items: [],
  isLoading: false,
}

export function WishlistProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(wishlistReducer, initialState)

  const fetchWishlist = useCallback(async () => {
    dispatch({ type: 'SET_LOADING', payload: true })
    try {
      // Mock data - in real app, fetch from API
      await new Promise(resolve => setTimeout(resolve, 500))
      
      const mockItems: WishlistItem[] = [
        {
          id: '1',
          userId: '1',
          propertyId: '3',
          addedAt: new Date('2024-01-20'),
        },
        {
          id: '2',
          userId: '1',
          propertyId: '4',
          addedAt: new Date('2024-02-10'),
        },
      ]

      dispatch({ type: 'SET_ITEMS', payload: mockItems })
    } catch (error) {
      console.error('Failed to fetch wishlist:', error)
    } finally {
      dispatch({ type: 'SET_LOADING', payload: false })
    }
  }, [])

  const addToWishlist = useCallback(async (propertyId: string) => {
    try {
      // Mock API call
      await new Promise(resolve => setTimeout(resolve, 300))
      
      const newItem: WishlistItem = {
        id: Math.random().toString(36).substring(2),
        userId: '1', // In real app, get from auth context
        propertyId,
        addedAt: new Date(),
      }

      dispatch({ type: 'ADD_ITEM', payload: newItem })
    } catch (error) {
      console.error('Failed to add to wishlist:', error)
      throw error
    }
  }, [])

  const removeFromWishlist = useCallback(async (propertyId: string) => {
    try {
      // Mock API call
      await new Promise(resolve => setTimeout(resolve, 300))
      
      dispatch({ type: 'REMOVE_ITEM', payload: propertyId })
    } catch (error) {
      console.error('Failed to remove from wishlist:', error)
      throw error
    }
  }, [])

  const isInWishlist = useCallback((propertyId: string) => {
    return state.items.some(item => item.propertyId === propertyId)
  }, [state.items])

  const value: WishlistContextType = {
    ...state,
    fetchWishlist,
    addToWishlist,
    removeFromWishlist,
    isInWishlist,
  }

  return <WishlistContext.Provider value={value}>{children}</WishlistContext.Provider>
}

export function useWishlist() {
  const context = useContext(WishlistContext)
  if (context === undefined) {
    throw new Error('useWishlist must be used within a WishlistProvider')
  }
  return context
}
