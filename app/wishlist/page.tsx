'use client'

import React, { useEffect, useState, useMemo, useCallback } from 'react'
import Link from 'next/link'
import { motion } from 'framer-motion'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import Header from '@/components/Header'
import { 
  Heart, 
  MapPin, 
  Building, 
  TrendingUp, 
  ArrowRight,
  X,
  ShoppingCart,
  Loader2
} from 'lucide-react'
import { Property } from '@/types'
import { formatCurrency, formatPercentage } from '@/lib/utils'
import { useWishlist } from '@/contexts/WishlistContext'
import { useAuth } from '@/contexts/AuthContext'
import { useRouter } from 'next/navigation'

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

export default function WishlistPage() {
  const router = useRouter()
  const { isAuthenticated, isLoading: authLoading } = useAuth()
  const { items, isLoading, fetchWishlist, removeFromWishlist } = useWishlist()
  const [properties, setProperties] = useState<Property[]>([])
  const [propertiesLoading, setPropertiesLoading] = useState(true)
  const [propertiesError, setPropertiesError] = useState<string | null>(null)

  // Fetch wishlist only when authenticated
  useEffect(() => {
    if (isAuthenticated) {
      fetchWishlist()
    }
  }, [isAuthenticated, fetchWishlist])

  // Fetch properties only when we have wishlist items (lazy load)
  useEffect(() => {
    // Skip if not authenticated or no wishlist items
    if (!isAuthenticated || items.length === 0) {
      setProperties([])
      setPropertiesLoading(false)
      return
    }

    // Only fetch properties if we have wishlist items to match
    const fetchProperties = async () => {
      try {
        setPropertiesLoading(true)
        setPropertiesError(null)
        
        // Get unique property IDs from wishlist
        const propertyIds = [...new Set(items.map(item => item.propertyId))]
        if (propertyIds.length === 0) {
          setPropertiesLoading(false)
          return
        }

        // Fetch properties (API doesn't support filtering by IDs, so we fetch and filter client-side)
        // Limit to a reasonable number based on wishlist count
        const limit = Math.max(50, propertyIds.length * 2)
        const response = await fetch(`/api/properties?limit=${limit}`)
        
        if (!response.ok) {
          setPropertiesError('Failed to fetch properties')
          return
        }
        
        const data = await response.json()
        // Filter to only properties in wishlist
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
  }, [items.length, isAuthenticated])

  // Redirect to home if not authenticated
  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      router.push('/')
    }
  }, [isAuthenticated, authLoading, router])

  // Show loading while checking auth
  if (authLoading || isLoading) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <div className="container mx-auto px-4 py-20 text-center">
          <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4" />
          <div className="animate-pulse">Loading your wishlist...</div>
        </div>
      </div>
    )
  }

  // Show access denied if not authenticated
  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <div className="container mx-auto px-4 py-20 text-center">
          <h1 className="text-2xl font-bold mb-4">Access Denied</h1>
          <p className="text-muted-foreground mb-6">Please log in to view your wishlist</p>
          <Link href="/">
            <Button>Go to Home</Button>
          </Link>
        </div>
      </div>
    )
  }

  // Memoize computed values to prevent unnecessary recalculations
  const wishlistProperties = useMemo(() => {
    return items.map(item => {
      const property = properties.find(p => p.id === item.propertyId)
      return { ...item, property }
    }).filter(item => item.property)
  }, [items, properties])

  // Memoize stats calculations
  const wishlistStats = useMemo(() => {
    if (wishlistProperties.length === 0) {
      return { totalValue: 0, averageYield: 0 }
    }
    const totalValue = wishlistProperties.reduce((sum, item) => sum + (item.property?.totalValue || 0), 0)
    const averageYield = wishlistProperties.reduce((sum, item) => sum + (item.property?.expectedYield || 0), 0) / wishlistProperties.length
    return { totalValue, averageYield }
  }, [wishlistProperties])

  const handleRemoveFromWishlist = useCallback(async (propertyId: string) => {
    try {
      await removeFromWishlist(propertyId)
    } catch (error) {
      console.error('Failed to remove from wishlist:', error)
    }
  }, [removeFromWishlist])

  return (
    <div className="min-h-screen bg-background">
      <Header />
      
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl md:text-4xl font-bold mb-4">Your Wishlist</h1>
          <p className="text-muted-foreground text-lg">
            Properties you've saved for future investment consideration.
          </p>
        </div>

        {/* Properties Loading State */}
        {propertiesLoading && (
          <div className="text-center py-12">
            <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4" />
            <h3 className="text-lg font-medium mb-2">Loading Properties...</h3>
            <p className="text-muted-foreground">Please wait while we fetch the latest properties.</p>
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

        {wishlistProperties.length > 0 ? (
          <>
            {/* Stats */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
              <Card>
                <CardContent className="pt-6">
                  <div className="text-2xl font-bold">{wishlistProperties.length}</div>
                  <p className="text-sm text-muted-foreground">Saved Properties</p>
                </CardContent>
              </Card>
              
              <Card>
                <CardContent className="pt-6">
                  <div className="text-2xl font-bold">
                    {formatCurrency(wishlistStats.totalValue)}
                  </div>
                  <p className="text-sm text-muted-foreground">Total Value</p>
                </CardContent>
              </Card>
              
              <Card>
                <CardContent className="pt-6">
                  <div className="text-2xl font-bold">
                    {formatPercentage(wishlistStats.averageYield).replace('+', '')}
                  </div>
                  <p className="text-sm text-muted-foreground">Average Expected Yield</p>
                </CardContent>
              </Card>
            </div>

            {/* Properties Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {wishlistProperties.map((item, index) => {
                const property = item.property!
                return (
                  <motion.div
                    key={item.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5, delay: index * 0.1 }}
                  >
                    <Card className="overflow-hidden hover:shadow-lg transition-shadow group">
                      <div className="relative">
                        <img
                          src={property.images && property.images.length > 0 ? property.images[0] : getFallbackImage(property.propertyType)}
                          alt={property.title}
                          className="w-full h-48 object-cover group-hover:scale-105 transition-transform duration-300"
                          onError={(e) => {
                            const target = e.target as HTMLImageElement
                            const fallback = getFallbackImage(property.propertyType)
                            if (target.src !== fallback) {
                              target.src = fallback
                            } else {
                              target.src = 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="400" height="300"%3E%3Crect fill="%23ddd" width="400" height="300"/%3E%3Ctext fill="%23999" font-family="sans-serif" font-size="20" dy="10.5" font-weight="bold" x="50%25" y="50%25" text-anchor="middle"%3ENo Image%3C/text%3E%3C/svg%3E'
                            }
                          }}
                        />
                        
                        {/* Status Badge */}
                        <div className="absolute top-4 left-4">
                          <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                            property.status === 'active' ? 'bg-green-500 text-white' :
                            property.status === 'sold_out' ? 'bg-red-500 text-white' :
                            'bg-yellow-500 text-white'
                          }`}>
                            {property.status === 'active' ? 'Available' :
                             property.status === 'sold_out' ? 'Sold Out' :
                             'Coming Soon'}
                          </span>
                        </div>

                        {/* Yield Badge */}
                        <div className="absolute top-4 right-4">
                          <span className="bg-primary text-primary-foreground px-2 py-1 rounded-full text-xs font-medium">
                            {formatPercentage(property.expectedYield).replace('+', '')} Yield
                          </span>
                        </div>

                        {/* Remove Button */}
                        <button
                          onClick={() => handleRemoveFromWishlist(property.id)}
                          className="absolute bottom-4 right-4 p-2 bg-background/80 backdrop-blur-sm rounded-full hover:bg-background transition-colors"
                          title="Remove from wishlist"
                        >
                          <X className="h-4 w-4 text-red-500" />
                        </button>

                        {/* Added Date */}
                        <div className="absolute bottom-4 left-4">
                          <span className="bg-background/80 backdrop-blur-sm px-2 py-1 rounded-full text-xs text-muted-foreground">
                            Added {item.addedAt.toLocaleDateString()}
                          </span>
                        </div>
                      </div>

                      <CardHeader>
                        <CardTitle className="line-clamp-1">{property.title}</CardTitle>
                        <CardDescription className="flex items-center">
                          <MapPin className="h-4 w-4 mr-1" />
                          {property.location}
                        </CardDescription>
                      </CardHeader>

                      <CardContent>
                        <div className="space-y-3 mb-4">
                          <div className="flex items-center justify-between">
                            <span className="text-sm text-muted-foreground flex items-center">
                              <Building className="h-4 w-4 mr-1" />
                              Total Value
                            </span>
                            <span className="font-medium">{formatCurrency(property.totalValue)}</span>
                          </div>
                          
                          <div className="flex items-center justify-between">
                            <span className="text-sm text-muted-foreground flex items-center">
                              <ShoppingCart className="h-4 w-4 mr-1" />
                              Min Investment
                            </span>
                            <span className="font-medium">{formatCurrency(property.tokenPrice)}</span>
                          </div>
                          
                          <div className="flex items-center justify-between">
                            <span className="text-sm text-muted-foreground flex items-center">
                              <TrendingUp className="h-4 w-4 mr-1" />
                              Available
                            </span>
                            <span className="font-medium">{property.availableTokens.toLocaleString()} tokens</span>
                          </div>

                          {/* Progress Bar */}
                          <div className="w-full bg-muted rounded-full h-2">
                            <div 
                              className="bg-primary h-2 rounded-full transition-all"
                              style={{ 
                                width: `${((property.totalTokens - property.availableTokens) / property.totalTokens) * 100}%` 
                              }}
                            />
                          </div>
                          <div className="text-xs text-muted-foreground text-center">
                            {Math.round(((property.totalTokens - property.availableTokens) / property.totalTokens) * 100)}% funded
                          </div>
                        </div>

                        <div className="flex gap-2">
                          <Link href={`/properties/${property.id}`} className="flex-1">
                            <Button className="w-full group">
                              View Details
                              <ArrowRight className="ml-2 h-4 w-4 group-hover:translate-x-1 transition-transform" />
                            </Button>
                          </Link>
                        </div>
                      </CardContent>
                    </Card>
                  </motion.div>
                )
              })}
            </div>
          </>
        ) : (
          /* Empty State */
          <div className="text-center py-16">
            <Heart className="h-16 w-16 text-muted-foreground mx-auto mb-6" />
            <h2 className="text-2xl font-bold mb-4">Your wishlist is empty</h2>
            <p className="text-muted-foreground mb-8 max-w-md mx-auto">
              Start adding properties to your wishlist by clicking the heart icon on any property you're interested in.
            </p>
            <Link href="/properties">
              <Button variant="gradient" size="lg">
                Browse Properties
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </Link>
          </div>
        )}

        {/* Quick Actions */}
        {wishlistProperties.length > 0 && (
          <div className="mt-12 text-center">
            <div className="bg-muted/30 rounded-lg p-8">
              <h3 className="text-xl font-bold mb-4">Ready to invest?</h3>
              <p className="text-muted-foreground mb-6">
                Turn your wishlist into investments and start earning returns.
              </p>
              <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <Link href="/properties">
                  <Button variant="outline">
                    Browse More Properties
                  </Button>
                </Link>
                <Link href="/dashboard">
                  <Button variant="gradient">
                    View Dashboard
                  </Button>
                </Link>
              </div>
            </div>
          </div>
        )}
          </>
        )}
      </div>
    </div>
  )
}
