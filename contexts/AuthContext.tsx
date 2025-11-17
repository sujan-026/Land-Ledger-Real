'use client'

import React, { createContext, useContext, useReducer, useEffect, ReactNode } from 'react'
import { useAccount, useDisconnect, useConnect } from 'wagmi'
import { User } from '@/types'
import { web3Modal } from '@/lib/wallet'

interface AuthState {
  user: User | null
  isLoading: boolean
  isAuthenticated: boolean
  walletAddress: string | null
  isConnecting: boolean
}

type AuthAction = 
  | { type: 'SET_LOADING'; payload: boolean }
  | { type: 'SET_USER'; payload: User | null }
  | { type: 'SET_WALLET_ADDRESS'; payload: string | null }
  | { type: 'SET_CONNECTING'; payload: boolean }
  | { type: 'LOGOUT' }

interface AuthContextType extends AuthState {
  login: (email: string, password: string) => Promise<void>
  register: (email: string, password: string, name: string, userRole: 'buyer' | 'seller' | 'both') => Promise<void>
  logout: () => void
  connectWallet: () => Promise<void>
  disconnectWallet: () => void
  updateProfile: (data: Partial<User>) => Promise<void>
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

const authReducer = (state: AuthState, action: AuthAction): AuthState => {
  switch (action.type) {
    case 'SET_LOADING':
      return { ...state, isLoading: action.payload }
    case 'SET_USER':
      return { 
        ...state, 
        user: action.payload, 
        isAuthenticated: !!action.payload,
        isLoading: false 
      }
    case 'SET_WALLET_ADDRESS':
      return { 
        ...state, 
        walletAddress: action.payload,
        user: state.user ? { ...state.user, walletAddress: action.payload } : null
      }
    case 'SET_CONNECTING':
      return { ...state, isConnecting: action.payload }
    case 'LOGOUT':
      return { 
        user: null, 
        isLoading: false, 
        isAuthenticated: false, 
        walletAddress: null,
        isConnecting: false 
      }
    default:
      return state
  }
}

const initialState: AuthState = {
  user: null,
  isLoading: true,
  isAuthenticated: false,
  walletAddress: null,
  isConnecting: false,
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(authReducer, initialState)
  const { address, isConnected } = useAccount()
  const { disconnect } = useDisconnect()
  const { connect, connectors, isPending } = useConnect()

  // Sync wallet address from wagmi
  useEffect(() => {
    if (isConnected && address) {
      dispatch({ type: 'SET_WALLET_ADDRESS', payload: address })
      // Update user wallet address if user is logged in
      const savedUser = localStorage.getItem('user_data')
      if (savedUser) {
        try {
          const user: User = JSON.parse(savedUser)
          updateUserWalletAddress(address)
        } catch (e) {
          // Ignore parse errors
        }
      }
    } else {
      dispatch({ type: 'SET_WALLET_ADDRESS', payload: null })
    }
  }, [isConnected, address])

  // Sync connecting state
  useEffect(() => {
    dispatch({ type: 'SET_CONNECTING', payload: isPending })
  }, [isPending])

  useEffect(() => {
    // Check for existing session on mount
    const checkAuth = async () => {
      try {
        const token = localStorage.getItem('auth_token')
        if (token) {
          // In production, validate token with API
          // For now, we'll check if user data exists in localStorage
          const savedUser = localStorage.getItem('user_data')
          if (savedUser) {
            try {
              const user: User = JSON.parse(savedUser)
              dispatch({ type: 'SET_USER', payload: user })
            } catch (e) {
              console.error('Failed to parse user data:', e)
            }
          }
        }
        dispatch({ type: 'SET_LOADING', payload: false })
      } catch (error) {
        console.error('Auth check failed:', error)
        dispatch({ type: 'SET_LOADING', payload: false })
      }
    }

    checkAuth()
  }, [])

  const updateUserWalletAddress = async (walletAddress: string) => {
    if (!state.user) return
    
    try {
      // Update wallet address in database via API
      const response = await fetch('/api/users', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          userId: state.user.id, 
          walletAddress 
        })
      })
      
      if (response.ok) {
        const updatedUser = { ...state.user, walletAddress }
        dispatch({ type: 'SET_USER', payload: updatedUser })
        localStorage.setItem('user_data', JSON.stringify(updatedUser))
      }
    } catch (error) {
      console.error('Failed to update wallet address:', error)
    }
  }

  const login = async (email: string, password: string) => {
    dispatch({ type: 'SET_LOADING', payload: true })
    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Login failed')
      }

      const { user, token } = data
      
      localStorage.setItem('auth_token', token)
      localStorage.setItem('user_data', JSON.stringify(user))
      dispatch({ type: 'SET_USER', payload: user })
      
      // Link wallet if connected
      if (isConnected && address) {
        await updateUserWalletAddress(address)
      }
    } catch (error) {
      dispatch({ type: 'SET_LOADING', payload: false })
      throw error
    }
  }

  const register = async (
    email: string, 
    password: string, 
    name: string, 
    userRole: 'buyer' | 'seller' | 'both' = 'buyer'
  ) => {
    dispatch({ type: 'SET_LOADING', payload: true })
    try {
      // Require wallet connection for registration
      if (!isConnected || !address) {
        throw new Error('Wallet connection is required. Please connect your wallet before creating an account.')
      }
      
      const walletAddress = address
      
      const response = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password, name, userRole, walletAddress })
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Registration failed')
      }

      const { user } = data
      
      // Auto-login after registration
      const loginResponse = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      })

      const loginData = await loginResponse.json()
      
      if (loginResponse.ok) {
        localStorage.setItem('auth_token', loginData.token)
        localStorage.setItem('user_data', JSON.stringify(user))
        dispatch({ type: 'SET_USER', payload: user })
      }
    } catch (error) {
      dispatch({ type: 'SET_LOADING', payload: false })
      throw error
    }
  }

  const logout = () => {
    localStorage.removeItem('auth_token')
    localStorage.removeItem('user_data')
    localStorage.removeItem('wallet_address')
    if (isConnected) {
      disconnect()
    }
    dispatch({ type: 'LOGOUT' })
  }

  const connectWallet = async () => {
    dispatch({ type: 'SET_CONNECTING', payload: true })
    try {
      // Open Web3Modal for wallet connection
      web3Modal.open()
      
      // The wallet connection will be handled by wagmi hooks
      // The useEffect above will sync the address when connected
    } catch (error) {
      console.error('Wallet connection failed:', error)
      dispatch({ type: 'SET_CONNECTING', payload: false })
    }
  }

  const disconnectWallet = () => {
    disconnect()
    localStorage.removeItem('wallet_address')
    dispatch({ type: 'SET_WALLET_ADDRESS', payload: null })
  }

  const updateProfile = async (data: Partial<User>) => {
    if (!state.user) return
    
    dispatch({ type: 'SET_LOADING', payload: true })
    try {
      // Update user state with new data
      const updatedUser = { ...state.user, ...data }
      dispatch({ type: 'SET_USER', payload: updatedUser })
      // Update localStorage
      localStorage.setItem('user_data', JSON.stringify(updatedUser))
      dispatch({ type: 'SET_LOADING', payload: false })
    } catch (error) {
      dispatch({ type: 'SET_LOADING', payload: false })
      throw error
    }
  }

  const value: AuthContextType = {
    ...state,
    login,
    register,
    logout,
    connectWallet,
    disconnectWallet,
    updateProfile,
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}
