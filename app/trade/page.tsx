'use client'

import React, { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import Header from '@/components/Header'
import { 
  TrendingUp, 
  TrendingDown, 
  ArrowUpDown,
  Clock,
  CheckCircle,
  XCircle,
  Plus,
  Building,
  DollarSign,
  Loader2,
  Activity,
  Zap
} from 'lucide-react'
import { formatCurrency } from '@/lib/utils'
import { Property, TradeOrder } from '@/types'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/contexts/AuthContext'

const tradeOrderSchema = z.object({
  propertyId: z.string().min(1, 'Property is required'),
  type: z.enum(['buy', 'sell']),
  tokens: z.number().min(1, 'Must trade at least 1 token'),
  pricePerToken: z.number().min(0.01, 'Price must be positive'),
})

type TradeOrderForm = z.infer<typeof tradeOrderSchema>

export default function TradePage() {
  const router = useRouter()
  const { user, isAuthenticated, isLoading: authLoading } = useAuth()
  const [isOrderDialogOpen, setIsOrderDialogOpen] = useState(false)
  const [selectedOrderType, setSelectedOrderType] = useState<'buy' | 'sell'>('buy')
  const [selectedProperty, setSelectedProperty] = useState<string>('')
  const [properties, setProperties] = useState<Property[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [openOrders, setOpenOrders] = useState<TradeOrder[]>([])
  const [filledTrades, setFilledTrades] = useState<TradeOrder[]>([])
  
  // Live simulation tracking
  const [liveSimulation, setLiveSimulation] = useState<any>(null)
  const [liveTrades, setLiveTrades] = useState<any[]>([])
  const [isSimulationRunning, setIsSimulationRunning] = useState(false)

  // Redirect to home if not authenticated
  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      router.push('/')
    }
  }, [isAuthenticated, authLoading, router])

  // Fetch properties and trade orders from API (only when authenticated)
  useEffect(() => {
    if (!isAuthenticated || authLoading) return

    const fetchAll = async () => {
      try {
        setLoading(true)
        setError(null)

        const token = localStorage.getItem('auth_token')
        const userData = localStorage.getItem('user_data')
        let userId = null
        if (userData) {
          try {
            const user = JSON.parse(userData)
            userId = user.id
          } catch (e) {
            // Ignore parse errors
          }
        }

        const headers: HeadersInit = {
          'Content-Type': 'application/json',
        }
        if (token) {
          headers['Authorization'] = `Bearer ${token}`
        }
        if (userId) {
          headers['x-user-id'] = userId
        }

        const [propsRes, openOrdersRes, filledTradesRes] = await Promise.all([
          fetch('/api/properties?limit=50'),
          fetch('/api/trade-orders?status=open&limit=50', { headers }),
          fetch(`/api/trade-orders?status=filled&limit=50`, { headers })
        ])

        if (!propsRes.ok) throw new Error('Failed to fetch properties')
        if (!openOrdersRes.ok) throw new Error('Failed to fetch open orders')
        if (!filledTradesRes.ok) throw new Error('Failed to fetch filled trades')

        const propsData = await propsRes.json()
        const openOrdersData = await openOrdersRes.json()
        const filledTradesData = await filledTradesRes.json()

        setProperties(propsData.properties || [])
        setOpenOrders(openOrdersData.orders || [])
        setFilledTrades(filledTradesData.orders || [])
      } catch (err) {
        console.error('Error fetching trading data:', err)
        setError(err instanceof Error ? err.message : 'Failed to load data')
      } finally {
        setLoading(false)
      }
    }

    fetchAll()
  }, [isAuthenticated, authLoading])

  // Check for active simulation
  useEffect(() => {
    if (!isAuthenticated || authLoading) return

    const checkSimulation = async () => {
      try {
        const token = localStorage.getItem('auth_token')
        const headers: HeadersInit = {
          'Content-Type': 'application/json',
        }
        if (token) {
          headers['Authorization'] = `Bearer ${token}`
        }

        const response = await fetch('/api/admin/trading-simulation', { headers })
        if (response.ok) {
          const data = await response.json()
          setIsSimulationRunning(data.isRunning)
        }
      } catch (error) {
        console.error('Error checking simulation status:', error)
      }
    }

    checkSimulation()
    const interval = setInterval(checkSimulation, 3000) // Check every 3 seconds

    return () => clearInterval(interval)
  }, [isAuthenticated, authLoading])

  // Poll for live simulation activity
  useEffect(() => {
    if (!isAuthenticated || authLoading) return

    const checkLiveSimulation = async () => {
      try {
        const token = localStorage.getItem('auth_token')
        const headers: HeadersInit = {
          'Content-Type': 'application/json',
        }
        if (token) {
          headers['Authorization'] = `Bearer ${token}`
        }

        const response = await fetch('/api/admin/trading-simulation?limit=1', { headers })
        if (response.ok) {
          const data = await response.json()
          if (data.sessions && data.sessions.length > 0) {
            const latestSession = data.sessions[0]
            
            if (latestSession.status === 'running') {
              setLiveSimulation(latestSession)
              
              // Fetch detailed session status
              const detailResponse = await fetch(`/api/admin/trading-simulation/${latestSession.id}`, { headers })
              if (detailResponse.ok) {
                const detailData = await detailResponse.json()
                setLiveTrades(detailData.session.recentTrades || [])
              }
            } else {
              setLiveSimulation(null)
              setLiveTrades([])
            }
          }
        }
      } catch (error) {
        console.error('Error checking for live simulation:', error)
      }
    }

    // Check immediately
    checkLiveSimulation()

    // Poll every 3 seconds
    const interval = setInterval(checkLiveSimulation, 3000)

    return () => clearInterval(interval)
  }, [isAuthenticated, authLoading])

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    reset,
    formState: { errors },
  } = useForm<TradeOrderForm>({
    resolver: zodResolver(tradeOrderSchema),
    defaultValues: {
      propertyId: '',
      type: 'buy',
      tokens: 1,
      pricePerToken: 0,
    },
  })

  const watchedTokens = watch('tokens')
  const watchedPrice = watch('pricePerToken')
  const watchedPropertyId = watch('propertyId')
  const watchedType = watch('type')

  const handleOrderTypeChange = (type: 'buy' | 'sell') => {
    setSelectedOrderType(type)
    setValue('type', type)
  }

  const handlePropertySelect = (propertyId: string) => {
    setSelectedProperty(propertyId)
    setValue('propertyId', propertyId)
    const property = properties.find(p => p.id === propertyId)
    if (property) {
      setValue('pricePerToken', property.tokenPrice)
    }
  }

  // Show loading or redirect if not authenticated
  if (authLoading || loading) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <div className="container mx-auto px-4 py-20 text-center">
          <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4" />
          <h1 className="text-2xl font-bold mb-4">Loading Trading Desk...</h1>
          <p className="text-muted-foreground">Please wait while we fetch the latest data.</p>
        </div>
      </div>
    )
  }

  // Show access denied if not authenticated
  if (!isAuthenticated || !user) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <div className="container mx-auto px-4 py-20 text-center">
          <h1 className="text-2xl font-bold mb-4">Access Denied</h1>
          <p className="text-muted-foreground mb-6">Please log in to access the trading desk</p>
          <Link href="/">
            <Button>Go to Home</Button>
          </Link>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <div className="container mx-auto px-4 py-20 text-center">
          <ArrowUpDown className="h-16 w-16 text-muted-foreground mx-auto mb-6" />
          <h1 className="text-2xl font-bold mb-4">Error Loading Data</h1>
          <p className="text-muted-foreground mb-8">{error}</p>
          <Button onClick={() => window.location.reload()}>Try Again</Button>
        </div>
      </div>
    )
  }

  const handleCreateOrder = async (data: TradeOrderForm) => {
    if (!isAuthenticated || !user) {
      setError('Please log in to create trade orders')
      return
    }

    if (user.kycStatus !== 'verified') {
      setError('KYC verification required. Please complete KYC verification before trading.')
      setIsOrderDialogOpen(false)
      return
    }

    if (!user.walletAddress) {
      setError('Wallet connection required. Please connect your wallet before trading.')
      setIsOrderDialogOpen(false)
      return
    }

    try {
      const token = localStorage.getItem('auth_token')
      const headers: HeadersInit = {
        'Content-Type': 'application/json',
      }
      if (token) {
        headers['Authorization'] = `Bearer ${token}`
      }
      headers['x-user-id'] = user.id

      const res = await fetch('/api/trade-orders', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          userId: user.id,
          propertyId: data.propertyId,
          type: data.type,
          tokens: data.tokens,
          pricePerToken: data.pricePerToken,
        })
      })
      if (!res.ok) {
        const errorData = await res.json().catch(() => ({ error: 'Failed to create order' }))
        throw new Error(errorData.error || errorData.details || 'Failed to create order')
      }
      
      // Refresh lists - reuse the token variable from above
      const refreshHeaders: HeadersInit = {
        'Content-Type': 'application/json',
      }
      if (token) {
        refreshHeaders['Authorization'] = `Bearer ${token}`
      }
      refreshHeaders['x-user-id'] = user.id

      const [openOrdersRes, filledTradesRes] = await Promise.all([
        fetch('/api/trade-orders?status=open&limit=50', { headers: refreshHeaders }),
        fetch('/api/trade-orders?status=filled&limit=50', { headers: refreshHeaders })
      ])
      const openOrdersData = await openOrdersRes.json()
      const filledTradesData = await filledTradesRes.json()
      setOpenOrders(openOrdersData.orders || [])
      setFilledTrades(filledTradesData.orders || [])
      setIsOrderDialogOpen(false)
      reset()
      setError(null) // Clear any previous errors
    } catch (error) {
      console.error('Failed to create order:', error)
      const errorMessage = error instanceof Error ? error.message : 'Failed to create order'
      setError(errorMessage)
    }
  }

  const openOrderDialog = (type: 'buy' | 'sell', propertyId?: string) => {
    setSelectedOrderType(type)
    setSelectedProperty(propertyId || '')
    setValue('type', type)
    if (propertyId) {
      setValue('propertyId', propertyId)
      const property = properties.find(p => p.id === propertyId)
      if (property) {
        setValue('pricePerToken', property.tokenPrice)
      }
    }
    setIsOrderDialogOpen(true)
  }

  const activeOrders = openOrders

  return (
    <div className="min-h-screen bg-background">
      <Header />
      
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="flex justify-between items-center mb-8">
          <div>
            <div className="flex items-center gap-3 mb-4">
              <h1 className="text-3xl md:text-4xl font-bold">Trading Desk</h1>
              {isSimulationRunning && (
                <span className="px-3 py-1 rounded-full text-sm font-medium bg-green-100 text-green-700 flex items-center animate-pulse">
                  <Activity className="h-4 w-4 mr-1" />
                  Live Trading Active
                </span>
              )}
            </div>
            <p className="text-muted-foreground text-lg">
              Trade property tokens on the secondary market.
            </p>
          </div>
          
          <Dialog open={isOrderDialogOpen} onOpenChange={setIsOrderDialogOpen}>
            <DialogTrigger asChild>
              <Button variant="gradient" size="lg" onClick={() => openOrderDialog('buy')}>
                <Plus className="mr-2 h-4 w-4" />
                Create Order
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-md">
              <DialogHeader>
                <DialogTitle>Create Trade Order</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleSubmit(handleCreateOrder)} className="space-y-6">
                {error && (
                  <div className="p-3 rounded-md bg-red-50 border border-red-200 text-red-700 text-sm">
                    {error}
                  </div>
                )}
                <div>
                  <label className="text-sm font-medium mb-2 block">Order Type</label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedOrderType('buy')
                        setValue('type', 'buy')
                      }}
                      className={`p-3 rounded-md border text-sm font-medium transition-colors ${
                        selectedOrderType === 'buy'
                          ? 'bg-green-100 border-green-500 text-green-700'
                          : 'border-border hover:bg-muted'
                      }`}
                    >
                      <TrendingUp className="h-4 w-4 mx-auto mb-1" />
                      Buy Order
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedOrderType('sell')
                        setValue('type', 'sell')
                      }}
                      className={`p-3 rounded-md border text-sm font-medium transition-colors ${
                        selectedOrderType === 'sell'
                          ? 'bg-red-100 border-red-500 text-red-700'
                          : 'border-border hover:bg-muted'
                      }`}
                    >
                      <TrendingDown className="h-4 w-4 mx-auto mb-1" />
                      Sell Order
                    </button>
                  </div>
                </div>

                <div>
                  <label className="text-sm font-medium mb-2 block">Property</label>
                  <select
                    {...register('propertyId')}
                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                  >
                    <option value="">Select a property</option>
                    {properties.map((property) => (
                      <option key={property.id} value={property.id}>
                        {property.title}
                      </option>
                    ))}
                  </select>
                  {errors.propertyId && (
                    <p className="text-red-500 text-sm mt-1">{errors.propertyId.message}</p>
                  )}
                </div>

                <div>
                  <label className="text-sm font-medium mb-2 block">Number of Tokens</label>
                  <Input
                    {...register('tokens', { valueAsNumber: true })}
                    type="number"
                    min="1"
                    className={errors.tokens ? 'border-red-500' : ''}
                  />
                  {errors.tokens && (
                    <p className="text-red-500 text-sm mt-1">{errors.tokens.message}</p>
                  )}
                </div>

                <div>
                  <label className="text-sm font-medium mb-2 block">Price per Token</label>
                  <Input
                    {...register('pricePerToken', { valueAsNumber: true })}
                    type="number"
                    step="0.01"
                    min="0.01"
                    className={errors.pricePerToken ? 'border-red-500' : ''}
                  />
                  {errors.pricePerToken && (
                    <p className="text-red-500 text-sm mt-1">{errors.pricePerToken.message}</p>
                  )}
                </div>

                <div className="space-y-2 p-4 bg-muted rounded-lg">
                  <div className="flex justify-between text-sm">
                    <span>Tokens:</span>
                    <span>{watchedTokens || 0}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span>Price per Token:</span>
                    <span>{formatCurrency(watchedPrice || 0)}</span>
                  </div>
                  <div className="flex justify-between font-medium">
                    <span>Total Value:</span>
                    <span>{formatCurrency((watchedTokens || 0) * (watchedPrice || 0))}</span>
                  </div>
                </div>

                <Button type="submit" className="w-full" variant="gradient">
                  Create {selectedOrderType === 'buy' ? 'Buy' : 'Sell'} Order
                </Button>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        {/* Live Simulation Banner */}
        {liveSimulation && (
          <div className="mb-6 p-4 bg-gradient-to-r from-green-500 to-blue-500 text-white rounded-lg shadow-lg animate-pulse">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="relative">
                  <div className="h-3 w-3 bg-white rounded-full animate-ping absolute"></div>
                  <div className="h-3 w-3 bg-white rounded-full relative"></div>
                </div>
                <div>
                  <div className="font-bold text-lg">🔴 LIVE TRADING SESSION</div>
                  <div className="text-sm opacity-90">
                    AI-powered bot traders are currently active on the market
                  </div>
                </div>
              </div>
              <div className="text-right">
                <div className="font-mono text-2xl font-bold">{liveTrades.length}</div>
                <div className="text-xs opacity-90">Live Trades</div>
              </div>
            </div>
          </div>
        )}

        {/* Live Simulation Banner */}
        {isSimulationRunning && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-6"
          >
            <Card className="border-2 border-green-500 bg-gradient-to-r from-green-50 to-blue-50">
              <CardContent className="py-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="p-2 rounded-full bg-green-100 animate-pulse">
                      <Zap className="h-6 w-6 text-green-600" />
                    </div>
                    <div>
                      <h3 className="font-bold text-lg text-green-900">Trading Simulation In Progress</h3>
                      <p className="text-sm text-green-700">
                        Bot traders are actively buying and selling properties. Your orders may be filled soon!
                      </p>
                    </div>
                  </div>
                  <div className="text-center">
                    <div className="text-3xl font-bold text-green-600 animate-pulse">
                      <Activity className="h-8 w-8 mx-auto" />
                    </div>
                    <div className="text-xs text-green-700 mt-1">Active</div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Market Overview */}
          <div className="lg:col-span-2">
            {/* Active Properties */}
            <Card className="mb-8">
              <CardHeader>
                <CardTitle>Active Properties</CardTitle>
                <CardDescription>Properties available for trading</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {properties.slice(0, 5).map((property) => (
                    <div key={property.id} className="flex items-center justify-between p-4 border rounded-lg">
                      <div className="flex items-center space-x-4">
                        <img
                          src={property.images && property.images.length > 0 ? property.images[0] : '/placeholder-property.jpg'}
                          alt={property.title}
                          className="w-12 h-12 rounded-lg object-cover"
                          onError={(e) => {
                            (e.target as HTMLImageElement).src = 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="100" height="100"%3E%3Crect fill="%23ddd" width="100" height="100"/%3E%3C/svg%3E';
                          }}
                        />
                        <div>
                          <div className="font-medium line-clamp-1">{property.title}</div>
                          <div className="text-sm text-muted-foreground">{property.location}</div>
                        </div>
                      </div>
                      <div className="flex items-center space-x-4">
                        <div className="text-right">
                          <div className="font-medium">{formatCurrency(property.tokenPrice)}</div>
                          <div className="text-sm text-muted-foreground">per token</div>
                        </div>
                        <div className="flex gap-2">
                          {isAuthenticated && user ? (
                            <>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => {
                                  if (user.kycStatus !== 'verified') {
                                    alert('KYC verification required. Please complete KYC verification first.')
                                    return
                                  }
                                  openOrderDialog('buy', property.id)
                                }}
                                disabled={user.kycStatus !== 'verified'}
                              >
                                <TrendingUp className="h-4 w-4 mr-1" />
                                Buy
                              </Button>
                              {(user.userRole === 'seller' || user.userRole === 'both') ? (
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => {
                                    if (user.kycStatus !== 'verified') {
                                      alert('Seller KYC verification required. Please complete seller KYC verification first.')
                                      return
                                    }
                                    openOrderDialog('sell', property.id)
                                  }}
                                  disabled={user.kycStatus !== 'verified'}
                                >
                                  <TrendingDown className="h-4 w-4 mr-1" />
                                  Sell
                                </Button>
                              ) : (
                                <Button
                                  size="sm"
                                  variant="outline"
                                  disabled
                                  title="Seller role required"
                                >
                                  <TrendingDown className="h-4 w-4 mr-1" />
                                  Sell (Seller Only)
                                </Button>
                              )}
                            </>
                          ) : (
                            <>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => alert('Please log in to buy or sell properties')}
                              >
                                <TrendingUp className="h-4 w-4 mr-1" />
                                Buy (Login Required)
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => alert('Please log in to buy or sell properties')}
                              >
                                <TrendingDown className="h-4 w-4 mr-1" />
                                Sell (Login Required)
                              </Button>
                            </>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Live Bot Trades (during simulation) */}
            {liveSimulation && liveTrades.length > 0 && (
              <Card className="mb-8 border-2 border-green-500">
                <CardHeader>
                  <div className="flex items-center gap-2">
                    <div className="h-2 w-2 bg-green-500 rounded-full animate-pulse"></div>
                    <CardTitle className="text-green-700">Live Bot Trading Activity</CardTitle>
                  </div>
                  <CardDescription>Real-time simulated trades happening now</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3 max-h-96 overflow-y-auto">
                    {liveTrades.slice(0, 10).map((trade, index) => (
                      <div 
                        key={trade.id} 
                        className="flex items-center justify-between p-3 border rounded-lg bg-gradient-to-r from-green-50 to-blue-50 animate-fade-in"
                        style={{ animationDelay: `${index * 0.1}s` }}
                      >
                        <div className="flex items-center space-x-3">
                          <div className={`p-2 rounded-full ${
                            trade.type === 'buy' ? 'bg-green-100 text-green-600' : 'bg-red-100 text-red-600'
                          }`}>
                            {trade.type === 'buy' ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
                          </div>
                          <div className="flex-1">
                            <div className="font-medium text-sm">
                              {trade.traderName}
                            </div>
                            <div className="text-xs text-muted-foreground line-clamp-1">
                              {trade.propertyTitle}
                            </div>
                            {trade.reasoning && (
                              <div className="text-xs text-blue-600 italic mt-1 line-clamp-1">
                                {trade.reasoning}
                              </div>
                            )}
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="font-medium text-sm">
                            {trade.type === 'buy' ? 'BOUGHT' : 'SOLD'} {Number(trade.tokens).toFixed(0)}
                          </div>
                          <div className="text-xs text-muted-foreground">
                            @ {formatCurrency(Number(trade.pricePerToken))}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Recent Trades */}
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="flex items-center gap-2">
                      Recent Trades
                      {isSimulationRunning && (
                        <span className="px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-700 flex items-center">
                          <Activity className="h-3 w-3 mr-1 animate-pulse" />
                          Live
                        </span>
                      )}
                    </CardTitle>
                    <CardDescription>Latest completed transactions</CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {filledTrades.length > 0 ? (
                    filledTrades.map((trade) => {
                      const property = properties.find(p => p.id === trade.propertyId)
                      return (
                        <div key={trade.id} className="flex items-center justify-between p-4 border rounded-lg">
                          <div className="flex items-center space-x-4">
                            <div className={`p-2 rounded-full ${
                              trade.type === 'buy' ? 'bg-green-100 text-green-600' : 'bg-red-100 text-red-600'
                            }`}>
                              {trade.type === 'buy' ? <TrendingUp className="h-4 w-4" /> : <TrendingDown className="h-4 w-4" />}
                            </div>
                            <div>
                              <div className="font-medium">
                                {trade.type === 'buy' ? 'Bought' : 'Sold'} {trade.tokens} tokens
                              </div>
                              <div className="text-sm text-muted-foreground line-clamp-1">
                                {property?.title || 'Unknown Property'}
                              </div>
                            </div>
                          </div>
                          <div className="text-right">
                            <div className="font-medium">{formatCurrency(trade.totalValue)}</div>
                            <div className="text-sm text-muted-foreground">
                              {formatCurrency(trade.pricePerToken)} per token
                            </div>
                            <div className="text-xs text-muted-foreground mt-1">
                              {new Date(trade.createdAt).toLocaleDateString()}
                            </div>
                          </div>
                        </div>
                      )
                    })
                  ) : (
                    <div className="text-center py-8">
                      <ArrowUpDown className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                      <h3 className="font-medium mb-2">No recent trades</h3>
                      <p className="text-sm text-muted-foreground">
                        Filled trade orders will appear here
                      </p>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Order Book */}
          <div>
            <Card>
              <CardHeader>
                <CardTitle>Your Orders</CardTitle>
                <CardDescription>Active and recent orders</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {activeOrders.length > 0 ? (
                    activeOrders.map((order) => {
                      const property = properties.find(p => p.id === order.propertyId)
                      return (
                        <div key={order.id} className="p-4 border rounded-lg">
                          <div className="flex items-center justify-between mb-2">
                            <div className={`flex items-center text-sm font-medium ${
                              order.type === 'buy' ? 'text-green-600' : 'text-red-600'
                            }`}>
                              {order.type === 'buy' ? <TrendingUp className="h-4 w-4 mr-1" /> : <TrendingDown className="h-4 w-4 mr-1" />}
                              {order.type.toUpperCase()}
                            </div>
                            <div className="flex items-center text-sm text-muted-foreground">
                              <Clock className="h-4 w-4 mr-1" />
                              Open
                            </div>
                          </div>
                          <div className="text-sm text-muted-foreground line-clamp-1 mb-2">
                            {property?.title || 'Unknown Property'}
                          </div>
                          <div className="space-y-1 text-sm">
                            <div className="flex justify-between">
                              <span>Tokens:</span>
                              <span>{order.tokens}</span>
                            </div>
                            <div className="flex justify-between">
                              <span>Price:</span>
                              <span>{formatCurrency(order.pricePerToken)}</span>
                            </div>
                            <div className="flex justify-between font-medium">
                              <span>Total:</span>
                              <span>{formatCurrency(order.totalValue)}</span>
                            </div>
                          </div>
                          <Button
                            variant="outline"
                            size="sm"
                            className="w-full mt-3"
                            onClick={async () => {
                              try {
                                const res = await fetch(`/api/trade-orders/${order.id}`, {
                                  method: 'PATCH',
                                  headers: { 'Content-Type': 'application/json' },
                                  body: JSON.stringify({ status: 'cancelled' })
                                })
                                if (!res.ok) throw new Error('Failed to cancel order')
                                const [openOrdersRes] = await Promise.all([
                                  fetch('/api/trade-orders?status=open&limit=50')
                                ])
                                const openOrdersData = await openOrdersRes.json()
                                setOpenOrders(openOrdersData.orders || [])
                              } catch (err) {
                                console.error(err)
                              }
                            }}
                          >
                            Cancel Order
                          </Button>
                        </div>
                      )
                    })
                  ) : (
                    <div className="text-center py-8">
                      <ArrowUpDown className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                      <h3 className="font-medium mb-2">No active orders</h3>
                      <p className="text-sm text-muted-foreground mb-4">
                        Create your first trade order to get started
                      </p>
                      <Button onClick={() => openOrderDialog('buy')}>
                        Create Order
                      </Button>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  )
}
