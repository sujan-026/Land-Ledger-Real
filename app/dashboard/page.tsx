'use client'

import React, { useEffect, useState, useMemo } from 'react'
import { motion } from 'framer-motion'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import Header from '@/components/Header'
import { 
  TrendingUp, 
  TrendingDown, 
  DollarSign, 
  Building, 
  ArrowUpRight,
  ArrowDownRight,
  Eye,
  Plus,
  Loader2
} from 'lucide-react'
import { formatCurrency, formatPercentage } from '@/lib/utils'
import { useAuth } from '@/contexts/AuthContext'
import { usePortfolio } from '@/contexts/PortfolioContext'
import { Property } from '@/types'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts'

// Helper function to get fallback image based on property type
const getFallbackImage = (propertyType: string): string => {
  const baseUrl = 'https://images.unsplash.com/photo-'
  const images: Record<string, string> = {
    residential: '1560448204-e02f11c3d0e2?w=800&h=600&fit=crop',
    commercial: '1486406146926-c627a92ad1ab?w=800&h=600&fit=crop',
    industrial: '1586528116311-ad8dd3c8310d?w=800&h=600&fit=crop',
  }
  return baseUrl + (images[propertyType] || images.residential)
}

// Mock chart data
const performanceData = [
  { month: 'Jan', value: 75000 },
  { month: 'Feb', value: 76500 },
  { month: 'Mar', value: 78000 },
  { month: 'Apr', value: 77200 },
  { month: 'May', value: 78500 },
  { month: 'Jun', value: 79800 },
]

const portfolioComposition = [
  { name: 'Residential', value: 45, color: '#3b82f6' },
  { name: 'Commercial', value: 35, color: '#10b981' },
  { name: 'Industrial', value: 20, color: '#f59e0b' },
]

const COLORS = ['#3b82f6', '#10b981', '#f59e0b']

export default function DashboardPage() {
  const router = useRouter()
  const { user, isAuthenticated, isLoading: authLoading } = useAuth()
  const { investments, transactions, stats, isLoading, fetchPortfolio } = usePortfolio()
  const [properties, setProperties] = useState<Property[]>([])
  const [propertiesLoading, setPropertiesLoading] = useState(true)
  const [propertiesError, setPropertiesError] = useState<string | null>(null)

  // Redirect admins to admin dashboard
  useEffect(() => {
    if (!authLoading && user?.isAdmin) {
      router.push('/admin')
      return
    }
  }, [authLoading, user, router])

  // Redirect to home if not authenticated
  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      router.push('/')
    }
  }, [isAuthenticated, authLoading, router])

  // Fetch portfolio data only when authenticated
  useEffect(() => {
    if (isAuthenticated && user && !user.isAdmin) {
      fetchPortfolio()
    }
  }, [isAuthenticated, user, fetchPortfolio])

  // Fetch properties only when we have investments (lazy load)
  useEffect(() => {
    // Skip if not authenticated, is admin, or no investments
    if (!isAuthenticated || !user || user.isAdmin) {
      setPropertiesLoading(false)
      return
    }

    // If no investments, don't fetch properties
    if (investments.length === 0) {
      setProperties([])
      setPropertiesLoading(false)
      return
    }

    // Only fetch properties if we have investments to match
    const fetchProperties = async () => {
      try {
        setPropertiesLoading(true)
        setPropertiesError(null)
        
        // Get unique property IDs from investments
        const propertyIds = [...new Set(investments.map(inv => inv.propertyId))]
        
        // Fetch properties (API doesn't support filtering by IDs, so we fetch and filter client-side)
        // Limit to a reasonable number based on investment count
        const limit = Math.max(50, propertyIds.length * 2)
        const response = await fetch(`/api/properties?limit=${limit}`)
        
        if (!response.ok) {
          setPropertiesError('Failed to fetch properties')
          return
        }
        
        const data = await response.json()
        // Filter to only properties we have investments in
        const relevantProperties = (data.properties || []).filter((p: Property) => 
          propertyIds.includes(p.id)
        )
        setProperties(relevantProperties)
      } catch (err) {
        console.error('Error fetching properties:', err)
        setPropertiesError('Failed to fetch properties')
      } finally {
        setPropertiesLoading(false)
      }
    }

    // Debounce to avoid multiple rapid calls
    const timeoutId = setTimeout(fetchProperties, 100)
    return () => clearTimeout(timeoutId)
  }, [investments.length, isAuthenticated, user])

  // Redirect admins (handled in useEffect, but show loading while redirecting)
  if (user?.isAdmin) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <div className="container mx-auto px-4 py-20 text-center">
          <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4" />
          <div className="animate-pulse">Redirecting to admin dashboard...</div>
        </div>
      </div>
    )
  }

  // Show loading or redirect if not authenticated
  if (authLoading || isLoading) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <div className="container mx-auto px-4 py-20 text-center">
          <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4" />
          <div className="animate-pulse">Loading your dashboard...</div>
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
          <p className="text-muted-foreground mb-6">Please log in to access your dashboard</p>
          <Link href="/">
            <Button>Go to Home</Button>
          </Link>
        </div>
      </div>
    )
  }

  // Memoize computed values to prevent unnecessary recalculations
  const recentTransactions = useMemo(() => transactions.slice(0, 5), [transactions])
  
  const userProperties = useMemo(() => {
    return investments.map(inv => {
      const property = properties.find(p => p.id === inv.propertyId)
      return { ...inv, property }
    })
  }, [investments, properties])

  return (
    <div className="min-h-screen bg-background">
      <Header />
      
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Welcome Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-2">Welcome back, {user?.name}!</h1>
          <p className="text-muted-foreground">Here's an overview of your real estate portfolio.</p>
        </div>

        {/* Properties Loading State */}
        {propertiesLoading && (
          <div className="text-center py-12">
            <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4" />
            <h3 className="text-lg font-medium mb-2">Loading Properties...</h3>
            <p className="text-muted-foreground">Please wait while we fetch the latest property data.</p>
          </div>
        )}

        {/* Properties Error State */}
        {propertiesError && !propertiesLoading && (
          <div className="text-center py-12">
            <Building className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
            <h3 className="text-lg font-medium mb-2">Error Loading Properties</h3>
            <p className="text-muted-foreground mb-4">{propertiesError}</p>
            <Button onClick={() => window.location.reload()}>Try Again</Button>
          </div>
        )}

        {/* Content - only show when not loading and no error */}
        {!propertiesLoading && !propertiesError && (
          <>
        {/* Stats Overview */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Total Portfolio Value</CardTitle>
                <DollarSign className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{formatCurrency(stats.totalValue)}</div>
                <p className="text-xs text-muted-foreground">
                  <span className={`inline-flex items-center ${stats.returnPercentage >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                    {stats.returnPercentage >= 0 ? <ArrowUpRight className="h-3 w-3 mr-1" /> : <ArrowDownRight className="h-3 w-3 mr-1" />}
                    {formatPercentage(stats.returnPercentage)}
                  </span>
                  {' '}from last month
                </p>
              </CardContent>
            </Card>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
          >
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Total Invested</CardTitle>
                <TrendingUp className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{formatCurrency(stats.totalInvested)}</div>
                <p className="text-xs text-muted-foreground">
                  Across {stats.properties} properties
                </p>
              </CardContent>
            </Card>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.2 }}
          >
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Total Returns</CardTitle>
                <TrendingUp className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-green-600">{formatCurrency(stats.totalReturns)}</div>
                <p className="text-xs text-muted-foreground">
                  {formatPercentage(stats.returnPercentage)} return rate
                </p>
              </CardContent>
            </Card>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.3 }}
          >
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Properties</CardTitle>
                <Building className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{stats.properties}</div>
                <p className="text-xs text-muted-foreground">
                  Active investments
                </p>
              </CardContent>
            </Card>
          </motion.div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Portfolio Performance Chart */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.4 }}
            className="lg:col-span-2"
          >
            <Card>
              <CardHeader>
                <CardTitle>Portfolio Performance</CardTitle>
                <CardDescription>Your portfolio value over the last 6 months</CardDescription>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <LineChart data={performanceData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="month" />
                    <YAxis tickFormatter={(value) => `$${(value / 1000).toFixed(0)}K`} />
                    <Tooltip formatter={(value) => [formatCurrency(value as number), 'Portfolio Value']} />
                    <Line 
                      type="monotone" 
                      dataKey="value" 
                      stroke="#3b82f6" 
                      strokeWidth={2}
                      dot={{ fill: '#3b82f6', strokeWidth: 2 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </motion.div>

          {/* Portfolio Composition */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.5 }}
          >
            <Card>
              <CardHeader>
                <CardTitle>Portfolio Composition</CardTitle>
                <CardDescription>Breakdown by property type</CardDescription>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={200}>
                  <PieChart>
                    <Pie
                      data={portfolioComposition}
                      cx="50%"
                      cy="50%"
                      innerRadius={40}
                      outerRadius={80}
                      dataKey="value"
                    >
                      {portfolioComposition.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(value) => [`${value}%`, 'Allocation']} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="mt-4 space-y-2">
                  {portfolioComposition.map((item, index) => (
                    <div key={item.name} className="flex items-center justify-between text-sm">
                      <div className="flex items-center">
                        <div 
                          className="w-3 h-3 rounded-full mr-2" 
                          style={{ backgroundColor: COLORS[index] }}
                        />
                        {item.name}
                      </div>
                      <span className="font-medium">{item.value}%</span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </motion.div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mt-8">
          {/* Your Properties */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.6 }}
          >
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle>Your Properties</CardTitle>
                  <CardDescription>Properties in your portfolio</CardDescription>
                </div>
                <Link href="/properties">
                  <Button variant="outline" size="sm">
                    <Plus className="h-4 w-4 mr-2" />
                    Invest More
                  </Button>
                </Link>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {userProperties.slice(0, 3).map((investment) => (
                    <div key={investment.id} className="flex items-center justify-between p-4 border rounded-lg">
                      <div className="flex items-center space-x-4">
                        {investment.property && (
                          <img
                            src={investment.property.images && investment.property.images.length > 0 ? investment.property.images[0] : getFallbackImage(investment.property.propertyType)}
                            alt={investment.property.title}
                            className="w-12 h-12 rounded-lg object-cover"
                          />
                        )}
                        <div>
                          <div className="font-medium line-clamp-1">
                            {investment.property?.title || 'Unknown Property'}
                          </div>
                          <div className="text-sm text-muted-foreground">
                            {investment.tokensOwned} tokens
                          </div>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="font-medium">{formatCurrency(investment.currentValue)}</div>
                        <div className={`text-sm ${investment.returns >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                          {investment.returns >= 0 ? '+' : ''}{formatCurrency(investment.returns)}
                        </div>
                      </div>
                    </div>
                  ))}
                  
                  {userProperties.length === 0 && (
                    <div className="text-center py-8">
                      <Building className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                      <h3 className="font-medium mb-2">No investments yet</h3>
                      <p className="text-sm text-muted-foreground mb-4">
                        Start building your real estate portfolio today
                      </p>
                      <Link href="/properties">
                        <Button>Browse Properties</Button>
                      </Link>
                    </div>
                  )}

                  {userProperties.length > 3 && (
                    <div className="text-center pt-4">
                      <Link href="/account/portfolio">
                        <Button variant="ghost">
                          View All Properties
                          <Eye className="ml-2 h-4 w-4" />
                        </Button>
                      </Link>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </motion.div>

          {/* Recent Transactions */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.7 }}
          >
            <Card>
              <CardHeader>
                <CardTitle>Recent Transactions</CardTitle>
                <CardDescription>Your latest investment activity</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {recentTransactions.map((transaction) => {
                    const property = properties.find(p => p.id === transaction.propertyId)
                    return (
                      <div key={transaction.id} className="flex items-center justify-between p-4 border rounded-lg">
                        <div className="flex items-center space-x-4">
                          <div className={`p-2 rounded-full ${
                            transaction.type === 'buy' ? 'bg-green-100 text-green-600' : 'bg-red-100 text-red-600'
                          }`}>
                            {transaction.type === 'buy' ? <TrendingUp className="h-4 w-4" /> : <TrendingDown className="h-4 w-4" />}
                          </div>
                          <div>
                            <div className="font-medium">
                              {transaction.type === 'buy' ? 'Purchased' : 'Sold'} {transaction.tokens} tokens
                            </div>
                            <div className="text-sm text-muted-foreground line-clamp-1">
                              {property?.title || 'Unknown Property'}
                            </div>
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="font-medium">{formatCurrency(transaction.price)}</div>
                          <div className="text-sm text-muted-foreground">
                            {transaction.createdAt.toLocaleDateString()}
                          </div>
                        </div>
                      </div>
                    )
                  })}

                  {recentTransactions.length === 0 && (
                    <div className="text-center py-8">
                      <TrendingUp className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                      <h3 className="font-medium mb-2">No transactions yet</h3>
                      <p className="text-sm text-muted-foreground">
                        Your investment transactions will appear here
                      </p>
                    </div>
                  )}

                  {recentTransactions.length > 0 && (
                    <div className="text-center pt-4">
                      <Link href="/account/portfolio">
                        <Button variant="ghost">
                          View All Transactions
                          <Eye className="ml-2 h-4 w-4" />
                        </Button>
                      </Link>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </motion.div>
        </div>
          </>
        )}
      </div>
    </div>
  )
}
