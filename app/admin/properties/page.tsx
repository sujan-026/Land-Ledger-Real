'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Header from '@/components/Header'
import { useAuth } from '@/contexts/AuthContext'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { 
  Building2, 
  DollarSign, 
  MapPin, 
  Search, 
  TrendingUp, 
  RefreshCw,
  Loader2,
  Brain,
  CheckCircle2,
  XCircle,
  Clock,
  ArrowLeft,
  AlertCircle
} from 'lucide-react'
import { Property } from '@/types'
import Link from 'next/link'

interface PropertyWithValuation extends Property {
  hasValuation?: boolean
  valuation?: {
    id: string
    aiScore: number
    confidence: number
    estimatedValue: number
    createdAt: string
    updatedAt: string
  }
}

type ValuationStatus = 'idle' | 'generating' | 'completed' | 'error'

export default function AdminPropertiesPage() {
  const router = useRouter()
  const { user, isLoading } = useAuth()
  const [properties, setProperties] = useState<PropertyWithValuation[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [valuationStatus, setValuationStatus] = useState<Record<string, ValuationStatus>>({})
  const [isChecking, setIsChecking] = useState(true)
  const [stats, setStats] = useState({
    total: 0,
    withValuation: 0,
    withoutValuation: 0
  })

  useEffect(() => {
    // Check if user is admin
    if (!isLoading) {
      if (!user) {
        router.push('/')
        return
      }
      
      if (!user.isAdmin) {
        router.push('/')
        return
      }
      
      setIsChecking(false)
    }
  }, [user, isLoading, router])

  useEffect(() => {
    if (!isChecking && user?.isAdmin) {
      fetchProperties()
    }
  }, [isChecking, user])

  const fetchProperties = async () => {
    try {
      setLoading(true)
      const response = await fetch('/api/admin/properties-valuations')
      if (response.ok) {
        const data = await response.json()
        setProperties(data.properties || [])
        setStats(data.stats || { total: 0, withValuation: 0, withoutValuation: 0 })
      }
    } catch (error) {
      console.error('Error fetching properties:', error)
    } finally {
      setLoading(false)
    }
  }

  const checkValuationStatus = async (propertyId: string) => {
    try {
      const response = await fetch(`/api/valuation/${propertyId}`)
      if (response.ok) {
        const data = await response.json()
        if (data.success && data.data) {
          // Valuation completed
          setValuationStatus(prev => ({ ...prev, [propertyId]: 'completed' }))
          // Refresh properties to get updated valuation status
          setTimeout(() => {
            fetchProperties()
          }, 1000)
          return true
        }
      }
      return false
    } catch (error) {
      console.error('Error checking valuation status:', error)
      return false
    }
  }

  const pollValuationStatus = (propertyId: string, maxAttempts: number = 30) => {
    let attempts = 0
    const pollInterval = setInterval(async () => {
      attempts++
      const completed = await checkValuationStatus(propertyId)
      
      if (completed || attempts >= maxAttempts) {
        clearInterval(pollInterval)
        if (!completed && attempts >= maxAttempts) {
          setValuationStatus(prev => ({ ...prev, [propertyId]: 'error' }))
        }
      }
    }, 2000) // Poll every 2 seconds
  }

  const handleGenerateValuation = async (propertyId: string, force: boolean = false) => {
    try {
      // Set status to generating
      setValuationStatus(prev => ({ ...prev, [propertyId]: 'generating' }))
      
      const response = await fetch('/api/valuation/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ propertyId, force })
      })

      if (response.ok) {
        const result = await response.json()
        if (result.cached) {
          setValuationStatus(prev => ({ ...prev, [propertyId]: 'completed' }))
          // Refresh to show the existing valuation
          fetchProperties()
        } else if (result.success) {
          // Start polling for completion
          pollValuationStatus(propertyId)
        } else {
          setValuationStatus(prev => ({ ...prev, [propertyId]: 'error' }))
        }
      } else {
        const error = await response.json()
        setValuationStatus(prev => ({ ...prev, [propertyId]: 'error' }))
        console.error('Failed to generate valuation:', error)
      }
    } catch (error) {
      console.error('Error generating valuation:', error)
      setValuationStatus(prev => ({ ...prev, [propertyId]: 'error' }))
    }
  }

  const filteredProperties = properties.filter(property =>
    property.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
    property.location.toLowerCase().includes(searchTerm.toLowerCase())
  )

  const propertyStats = {
    total: properties.length,
    active: properties.filter(p => p.status === 'active').length,
    soldOut: properties.filter(p => p.status === 'sold_out').length,
    comingSoon: properties.filter(p => p.status === 'coming_soon').length,
    totalValue: properties.reduce((sum, p) => sum + (p.totalValue || 0), 0)
  }

  if (isLoading || isChecking) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <div className="container mx-auto px-4 py-20 text-center">
          <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4" />
          <p>Loading...</p>
        </div>
      </div>
    )
  }

  if (!user || !user.isAdmin) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <div className="container mx-auto px-4 py-20 text-center">
          <AlertCircle className="h-12 w-12 text-red-500 mx-auto mb-4" />
          <h1 className="text-2xl font-bold mb-2">Access Denied</h1>
          <p className="text-muted-foreground mb-4">
            You do not have permission to access this page.
          </p>
          <Button onClick={() => router.push('/')}>
            Go to Home
          </Button>
        </div>
      </div>
    )
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <div className="container mx-auto px-4 py-20 text-center">
          <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4" />
          <p>Loading properties...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background">
      <Header />
      
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center gap-4 mb-4">
            <Link href="/admin">
              <Button variant="ghost" size="sm">
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back to Dashboard
              </Button>
            </Link>
          </div>
          <h1 className="text-3xl font-bold mb-2">Properties Management</h1>
          <p className="text-muted-foreground">Manage properties and generate AI valuations.</p>
        </div>

        {/* Stats Overview */}
        <div className="grid grid-cols-1 md:grid-cols-7 gap-4 mb-8">
          <Card>
            <CardHeader className="pb-2">
              <CardDescription>Total Properties</CardDescription>
              <CardTitle className="text-3xl">{propertyStats.total}</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-xs text-muted-foreground flex items-center">
                <Building2 className="h-3 w-3 mr-1" />
                All listings
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardDescription>With Valuation</CardDescription>
              <CardTitle className="text-3xl text-green-600">{stats.withValuation}</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-xs text-muted-foreground flex items-center">
                <CheckCircle2 className="h-3 w-3 mr-1" />
                AI analyzed
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardDescription>Without Valuation</CardDescription>
              <CardTitle className="text-3xl text-orange-600">{stats.withoutValuation}</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-xs text-muted-foreground flex items-center">
                <AlertCircle className="h-3 w-3 mr-1" />
                Needs analysis
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardDescription>Active</CardDescription>
              <CardTitle className="text-3xl text-blue-600">{propertyStats.active}</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-xs text-muted-foreground flex items-center">
                <CheckCircle2 className="h-3 w-3 mr-1" />
                Available now
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardDescription>Sold Out</CardDescription>
              <CardTitle className="text-3xl text-gray-600">{propertyStats.soldOut}</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-xs text-muted-foreground flex items-center">
                <XCircle className="h-3 w-3 mr-1" />
                Fully funded
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardDescription>Coming Soon</CardDescription>
              <CardTitle className="text-3xl text-purple-600">{propertyStats.comingSoon}</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-xs text-muted-foreground flex items-center">
                <Clock className="h-3 w-3 mr-1" />
                Upcoming
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardDescription>Total Value</CardDescription>
              <CardTitle className="text-3xl">${(propertyStats.totalValue / 1000000).toFixed(1)}M</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-xs text-muted-foreground flex items-center">
                <DollarSign className="h-3 w-3 mr-1" />
                Portfolio value
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Search */}
        <div className="mb-6">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              type="text"
              placeholder="Search properties by title or location..."
              className="pl-10"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </div>

        {/* Properties List */}
        <div className="space-y-4">
          {filteredProperties.length === 0 ? (
            <Card>
              <CardContent className="py-12 text-center text-muted-foreground">
                No properties found
              </CardContent>
            </Card>
          ) : (
            filteredProperties.map((property) => (
              <Card key={property.id} className="overflow-hidden">
                <CardContent className="p-6">
                  <div className="flex flex-col md:flex-row gap-6">
                    {/* Property Info */}
                    <div className="flex-1">
                      <div className="flex items-start justify-between mb-3">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-2">
                            <h3 className="text-xl font-bold">{property.title}</h3>
                            {/* Valuation Status Badge */}
                            {property.hasValuation ? (
                              <span className="px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-700 flex items-center">
                                <Brain className="h-3 w-3 mr-1" />
                                Has Valuation
                              </span>
                            ) : (
                              <span className="px-2 py-1 rounded-full text-xs font-medium bg-orange-100 text-orange-700 flex items-center">
                                <AlertCircle className="h-3 w-3 mr-1" />
                                No Valuation
                              </span>
                            )}
                            {/* Generation Status Badge */}
                            {valuationStatus[property.id] === 'generating' && (
                              <span className="px-2 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-700 flex items-center">
                                <Loader2 className="h-3 w-3 mr-1 animate-spin" />
                                Generating...
                              </span>
                            )}
                            {valuationStatus[property.id] === 'completed' && (
                              <span className="px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-700 flex items-center">
                                <CheckCircle2 className="h-3 w-3 mr-1" />
                                Completed
                              </span>
                            )}
                            {valuationStatus[property.id] === 'error' && (
                              <span className="px-2 py-1 rounded-full text-xs font-medium bg-red-100 text-red-700 flex items-center">
                                <XCircle className="h-3 w-3 mr-1" />
                                Error
                              </span>
                            )}
                          </div>
                          <div className="flex items-center text-muted-foreground mb-2">
                            <MapPin className="h-4 w-4 mr-1" />
                            {property.location}
                          </div>
                          {property.hasValuation && property.valuation && (
                            <div className="text-sm text-muted-foreground mb-2">
                              <span className="font-medium">AI Score: {property.valuation.aiScore}/100</span>
                              {' • '}
                              <span>Confidence: {property.valuation.confidence}%</span>
                              {' • '}
                              <span>Est. Value: ${property.valuation.estimatedValue.toLocaleString()}</span>
                            </div>
                          )}
                        </div>
                        <div className="flex items-center gap-2">
                          <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                            property.status === 'active' 
                              ? 'bg-green-100 text-green-700' 
                              : property.status === 'sold_out'
                              ? 'bg-gray-100 text-gray-700'
                              : 'bg-blue-100 text-blue-700'
                          }`}>
                            {property.status === 'active' ? 'Active' : property.status === 'sold_out' ? 'Sold Out' : 'Coming Soon'}
                          </span>
                        </div>
                      </div>

                      {/* Stats */}
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
                        <div>
                          <div className="text-sm text-muted-foreground">Total Value</div>
                          <div className="font-semibold">${property.totalValue.toLocaleString()}</div>
                        </div>
                        <div>
                          <div className="text-sm text-muted-foreground">Token Price</div>
                          <div className="font-semibold">${property.tokenPrice}</div>
                        </div>
                        <div>
                          <div className="text-sm text-muted-foreground">Available</div>
                          <div className="font-semibold">{property.availableTokens.toLocaleString()} / {property.totalTokens.toLocaleString()}</div>
                        </div>
                        <div>
                          <div className="text-sm text-muted-foreground">Expected Yield</div>
                          <div className="font-semibold flex items-center">
                            <TrendingUp className="h-4 w-4 mr-1 text-green-600" />
                            {property.expectedYield}%
                          </div>
                        </div>
                      </div>

                      <p className="text-sm text-muted-foreground line-clamp-2">
                        {property.description}
                      </p>
                    </div>

                    {/* Actions */}
                    <div className="flex flex-col gap-2 min-w-[200px]">
                      <Link href={`/properties/${property.id}`}>
                        <Button variant="outline" className="w-full">
                          <Building2 className="h-4 w-4 mr-2" />
                          View Details
                        </Button>
                      </Link>

                      {property.hasValuation ? (
                        <Link href={`/valuation/${property.id}`} className="w-full">
                          <Button variant="outline" className="w-full">
                            <Brain className="h-4 w-4 mr-2" />
                            View Valuation
                          </Button>
                        </Link>
                      ) : (
                        <Button
                          variant="default"
                          className="w-full"
                          onClick={() => handleGenerateValuation(property.id, false)}
                          disabled={valuationStatus[property.id] === 'generating'}
                        >
                          {valuationStatus[property.id] === 'generating' ? (
                            <>
                              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                              Generating...
                            </>
                          ) : (
                            <>
                              <Brain className="h-4 w-4 mr-2" />
                              Generate Valuation
                            </>
                          )}
                        </Button>
                      )}

                      {property.hasValuation && (
                        <Button
                          variant="secondary"
                          className="w-full"
                          onClick={() => handleGenerateValuation(property.id, true)}
                          disabled={valuationStatus[property.id] === 'generating'}
                        >
                          {valuationStatus[property.id] === 'generating' ? (
                            <>
                              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                              Regenerating...
                            </>
                          ) : (
                            <>
                              <RefreshCw className="h-4 w-4 mr-2" />
                              Force Regenerate
                            </>
                          )}
                        </Button>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </div>
      </div>
    </div>
  )
}

